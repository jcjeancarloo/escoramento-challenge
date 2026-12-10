import { RequestRepository } from '../repositories/request.repository.js';
import { RequestDocument } from '../models/request.js';
import { RequestStatus, Attachment, StatusTransition } from '@escoramento/contracts';
import { isValidTransition } from '../models/request.js';
import { StorageAdapter } from '../plugins/storage.adapter.js';
import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';
import { Readable } from 'stream';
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
    const doc = await this.repository.findByProtocol(protocol);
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

    const fileId = randomUUID();
    const ext = this.getExtensionFromMime(file.mimeType);
    const s3Key = `requests/${requestId}/${fileId}.${ext}`;

    const stream = Readable.from(file.buffer);
    await this.storage.upload(s3Key, stream, file.mimeType);

    const attachment: Attachment = {
      fileId,
      originalName: file.originalName,
      mimeType: file.mimeType as Attachment['mimeType'],
      size: file.size,
      uploadedAt: new Date().toISOString(),
    };

    const updated = await this.repository.addAttachment(requestId, attachment);
    if (!updated) {
      await this.storage.delete(s3Key);
      throw new Error('Failed to add attachment');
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

    const updated = await this.repository.removeAttachment(requestId, fileId);
    if (!updated) {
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

  private getExtensionFromMime(mimeType: string): string {
    switch (mimeType) {
      case 'application/pdf': return 'pdf';
      case 'image/png': return 'png';
      case 'image/jpeg': return 'jpg';
      default: return 'bin';
    }
  }
}
