import { RequestRepository } from '../repositories/request.repository.js';
import { RequestDocument } from '../models/request.js';
import { RequestStatus, Attachment, StatusTransition } from '@escoramento/contracts';
import { isValidTransition } from '../models/request.js';
import { StorageAdapter } from '../plugins/storage.adapter.js';
import { validateFile } from '../services/file.service.js';
import { randomUUID } from 'crypto';
import { Readable } from 'stream';
import bcrypt from 'bcryptjs';
import { generateProtocol } from '../repositories/request.repository.js';

export interface CreateRequestInput {
  name: string;
  email: string;
  phone: string;
  description: string;
  attachments?: Attachment[];
}

export interface CreateRequestResult {
  request: RequestDocument;
  consultationToken: string;
}

export class RequestService {
  constructor(
    private repository: RequestRepository,
    private storage: StorageAdapter
  ) {}

  async createRequest(input: CreateRequestInput): Promise<CreateRequestResult> {
    const requestId = randomUUID();
    const protocol = generateProtocol();
    const consultationToken = randomUUID().replace(/-/g, '');
    const consultationTokenHash = await bcrypt.hash(consultationToken, 12);
    const now = new Date();

    const request: RequestDocument = {
      requestId,
      protocol,
      consultationTokenHash,
      status: 'PENDING',
      customer: {
        name: input.name,
        email: input.email,
        phone: input.phone,
      },
      description: input.description,
      attachments: input.attachments ?? [],
      createdAt: now,
      updatedAt: now,
      statusHistory: [{
        from: 'PENDING',
        to: 'PENDING',
        at: now.toISOString(),
        by: 'customer',
      }],
    };

    const created = await this.repository.insert(request);
    return { request: created, consultationToken };
  }

  async getRequestForTracking(protocol: string, token: string): Promise<RequestDocument | null> {
    // Look up by protocol (primary) with fallback to requestId for compatibility
    // with callers that pass the internal request identifier.
    const doc =
      (await this.repository.findByProtocol(protocol)) ??
      (await this.repository.findByRequestId(protocol));
    if (!doc) return null;

    const valid = await bcrypt.compare(token, doc.consultationTokenHash);
    if (!valid) return null;

    return doc;
  }

  async getRequestForAdmin(requestId: string): Promise<RequestDocument | null> {
    // Resolve pelo protocolo público (usado nas URLs de detalhes) primeiro,
    // com fallback para o identificador interno (compatibilidade com chamadas
    // que ainda usam o requestId/ObjectId).
    return (
      (await this.repository.findByProtocol(requestId)) ??
      (await this.repository.findByRequestId(requestId))
    );
  }

  async listRequests(query: { page: number; limit: number; status?: RequestStatus }) {
    return this.repository.findPaginated(query);
  }

  async getStats() {
    return this.repository.getStats();
  }

  async backfillProtocols(): Promise<number> {
    return this.repository.backfillProtocols();
  }

  async updateRequest(
    requestId: string,
    updates: Partial<Pick<RequestDocument, 'customer' | 'description'>>
  ): Promise<RequestDocument | null> {
    return this.repository.updateFields(requestId, updates);
  }

  async changeStatus(
    requestId: string,
    newStatus: RequestStatus,
    adminId: string
  ): Promise<RequestDocument | null> {
    const current = await this.repository.findByRequestId(requestId);
    if (!current) return null;

    if (!isValidTransition(current.status, newStatus)) {
      throw new Error(`Invalid status transition from ${current.status} to ${newStatus}`);
    }

    const transition: StatusTransition = {
      from: current.status,
      to: newStatus,
      at: new Date().toISOString(),
      by: 'admin',
      adminId,
    };

    return this.repository.updateStatus(requestId, newStatus, transition);
  }

  async addAttachment(
    requestId: string,
    file: { originalName: string; mimeType: string; size: number; buffer: Buffer }
  ): Promise<Attachment> {
    const count = await this.repository.countAttachments(requestId);
    if (count >= 5) {
      throw new Error('Maximum of 5 attachments per request');
    }

    // Validate file size, MIME type, and magic bytes before any storage write.
    // This keeps the service layer as the single validation point for both
    // the public create flow and the admin upload flow.
    const validated = await validateFile({
      originalName: file.originalName,
      buffer: file.buffer,
      size: file.size,
    });

    const fileId = randomUUID();
    const ext = this.getExtensionFromMime(validated.mimeType);
    const s3Key = `requests/${requestId}/${fileId}.${ext}`;

    // Upload to storage first, then persist metadata.
    // Buffer is passed directly with ContentLength known (set by S3 adapter).
    await this.storage.upload(s3Key, validated.buffer, validated.mimeType, validated.size);

    const attachment: Attachment = {
      fileId,
      originalName: validated.originalName,
      mimeType: validated.mimeType as Attachment['mimeType'],
      size: validated.size,
      uploadedAt: new Date().toISOString(),
    };

    try {
      const updated = await this.repository.addAttachment(requestId, attachment);
      if (!updated) {
        // MongoDB persisted nothing — compensate by deleting the storage object.
        try {
          await this.storage.delete(s3Key);
        } catch (delErr) {
          // Log and continue; orphan will need manual cleanup.
          console.warn(`Compensating delete failed for ${s3Key}:`, delErr);
        }
        throw new Error('Failed to add attachment');
      }
    } catch (err) {
      // If the error is not from our own throw above (e.g. DB error),
      // still attempt compensating delete.
      if (!(err instanceof Error && err.message === 'Failed to add attachment')) {
        try {
          await this.storage.delete(s3Key);
        } catch (delErr) {
          console.warn(`Compensating delete failed for ${s3Key}:`, delErr);
        }
      }
      throw err;
    }

    return attachment;
  }

  async removeAttachment(requestId: string, fileId: string): Promise<{ attachment: Attachment; s3Key: string } | null> {
    const doc = await this.repository.findByRequestId(requestId);
    if (!doc) return null;

    const attachment = doc.attachments.find(a => a.fileId === fileId);
    if (!attachment) return null;

    const ext = this.getExtensionFromMime(attachment.mimeType);
    const s3Key = `requests/${requestId}/${fileId}.${ext}`;

    // Remove from storage first, then metadata. If storage delete fails,
    // we still remove metadata and log for orphan cleanup (S3 object remains).
    let storageDeleted = false;
    try {
      await this.storage.delete(s3Key);
      storageDeleted = true;
    } catch (err) {
      // Log but continue — metadata removal proceeds; orphan S3 object possible.
      console.warn(`Storage delete failed for ${s3Key}:`, err);
    }

    const updated = await this.repository.removeAttachment(requestId, fileId);
    if (!updated) {
      // MongoDB remove failed. If storage was deleted, we cannot re-upload
      // (stream consumed) — log for manual reconciliation.
      if (storageDeleted) {
        console.warn(`Metadata remove failed for ${s3Key}; S3 object already deleted. Manual reconciliation needed.`);
      }
      throw new Error('Failed to remove attachment');
    }

    return { attachment, s3Key };
  }

  async getSignedDownloadUrl(requestId: string, fileId: string): Promise<string | null> {
    const doc = await this.repository.findByRequestId(requestId);
    if (!doc) return null;

    const attachment = doc.attachments.find(a => a.fileId === fileId);
    if (!attachment) return null;

    const ext = this.getExtensionFromMime(attachment.mimeType);
    const s3Key = `requests/${requestId}/${fileId}.${ext}`;

    return this.storage.getSignedUrl(s3Key, 300);
  }

  async downloadAttachment(
    requestId: string,
    fileId: string
  ): Promise<{ stream: Readable; contentType: string; size: number; originalName: string } | null> {
    const doc = await this.repository.findByRequestId(requestId);
    if (!doc) return null;

    const attachment = doc.attachments.find(a => a.fileId === fileId);
    if (!attachment) return null;

    const ext = this.getExtensionFromMime(attachment.mimeType);
    const s3Key = `requests/${requestId}/${fileId}.${ext}`;

    const result = await this.storage.download(s3Key);
    if (!result) return null;

    return {
      stream: result.stream,
      contentType: result.contentType,
      size: result.size,
      originalName: attachment.originalName,
    };
  }

  private getExtensionFromMime(mimeType: string): string {
    switch (mimeType) {
      case 'application/pdf': return 'pdf';
      case 'image/png': return 'png';
      case 'image/jpeg': return 'jpg';
      default: return 'bin';
    }
  }
}
