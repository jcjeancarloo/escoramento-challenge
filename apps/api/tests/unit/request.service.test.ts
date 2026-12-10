import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RequestStatus, Attachment, StatusTransition } from '@escoramento/contracts';
import { createMockRepository, createMockStorage, createTestRequest, createTestAttachment, setupTestEnv } from '../utils/test-helpers.js';

// Mock bcryptjs at the top level - use real hash but mocked compare
vi.mock('bcryptjs', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      ...actual.default,
      compare: vi.fn(),
    },
  };
});

import { RequestService } from '../../src/services/request.service.js';
import bcrypt from 'bcryptjs';

setupTestEnv();

describe('RequestService', () => {
  let service: RequestService;
  let mockRepository: ReturnType<typeof createMockRepository>;
  let mockStorage: ReturnType<typeof createMockStorage>;

  beforeEach(() => {
    mockRepository = createMockRepository();
    mockStorage = createMockStorage();
    service = new RequestService(mockRepository as any, mockStorage as any);
    vi.clearAllMocks();
  });

  describe('createRequest', () => {
    it('should create request with generated requestId, consultationToken, status=PENDING, hashed token, timestamps, and initial statusHistory', async () => {
      const input = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '11999999999',
        description: 'Test request',
      };

      const createdRequest = createTestRequest({
        requestId: 'generated-request-id',
        consultationTokenHash: '$2a$12$hashedtoken',
        status: 'PENDING',
        customer: input,
      });

      mockRepository.insert.mockResolvedValue(createdRequest);

      const result = await service.createRequest(input);

      expect(result).toHaveProperty('request');
      expect(result).toHaveProperty('consultationToken');
      expect(result.request.requestId).toBe('generated-request-id');
      expect(result.request.status).toBe('PENDING');
      expect(result.request.consultationTokenHash).toBe('$2a$12$hashedtoken');
      expect(result.request.createdAt).toBeInstanceOf(Date);
      expect(result.request.updatedAt).toBeInstanceOf(Date);
      expect(result.request.statusHistory).toHaveLength(1);
      expect(result.request.statusHistory[0]).toEqual({
        from: 'PENDING',
        to: 'PENDING',
        by: 'customer',
        at: expect.any(String),
      });
      expect(result.consultationToken).toBeDefined();
      expect(result.consultationToken).toHaveLength(32); // UUID without hyphens
      expect(mockRepository.insert).toHaveBeenCalledOnce();
    });

    it('should include attachments if provided', async () => {
      const attachments: Attachment[] = [
        createTestAttachment({ fileId: 'file-1', originalName: 'doc.pdf' }),
      ];
      const input = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '11999999999',
        description: 'Test request',
        attachments,
      };

      const createdRequest = createTestRequest({
        requestId: 'req-with-attachments',
        attachments,
      });

      mockRepository.insert.mockResolvedValue(createdRequest);

      const result = await service.createRequest(input);

      expect(result.request.attachments).toEqual(attachments);
    });
  });

  describe('getRequestForTracking', () => {
    beforeEach(() => {
      vi.resetAllMocks();
    });

    it('should return document when token is valid (bcrypt.compare returns true)', async () => {
      const request = createTestRequest({
        requestId: 'track-req-1',
        consultationTokenHash: '$2a$12$validhash',
      });

      mockRepository.findByRequestId.mockResolvedValue(request);
      vi.mocked(bcrypt.compare).mockResolvedValue(true);

      const result = await service.getRequestForTracking('track-req-1', 'valid-token');

      expect(result).toEqual(request);
      expect(mockRepository.findByRequestId).toHaveBeenCalledWith('track-req-1');
    });

    it('should return null when request not found', async () => {
      mockRepository.findByRequestId.mockResolvedValue(null);

      const result = await service.getRequestForTracking('non-existent', 'token');

      expect(result).toBeNull();
    });

    it('should return null when token is invalid (bcrypt.compare returns false)', async () => {
      const request = createTestRequest({
        requestId: 'track-req-2',
        consultationTokenHash: '$2a$12$validhash',
      });

      mockRepository.findByRequestId.mockResolvedValue(request);
      vi.mocked(bcrypt.compare).mockResolvedValue(false);

      const result = await service.getRequestForTracking('track-req-2', 'invalid-token');

      expect(result).toBeNull();
    });
  });

  describe('getRequestForAdmin', () => {
    it('should return complete document for admin', async () => {
      const request = createTestRequest({ requestId: 'admin-req-1' });
      mockRepository.findByRequestId.mockResolvedValue(request);

      const result = await service.getRequestForAdmin('admin-req-1');

      expect(result).toEqual(request);
      expect(mockRepository.findByRequestId).toHaveBeenCalledWith('admin-req-1');
    });

    it('should return null when not found', async () => {
      mockRepository.findByRequestId.mockResolvedValue(null);

      const result = await service.getRequestForAdmin('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('listRequests', () => {
    it('should delegate to repository.findPaginated', async () => {
      const paginatedResult = {
        items: [
          { requestId: 'req-1', status: 'PENDING' as RequestStatus, customerName: 'A', customerEmail: 'a@b.com', createdAt: '2024-01-01T00:00:00Z', updatedAt: '2024-01-01T00:00:00Z', attachmentCount: 0 },
        ],
        total: 1,
      };

      mockRepository.findPaginated.mockResolvedValue(paginatedResult);

      const result = await service.listRequests({ page: 1, limit: 20, status: 'PENDING' });

      expect(result).toEqual(paginatedResult);
      expect(mockRepository.findPaginated).toHaveBeenCalledWith({ page: 1, limit: 20, status: 'PENDING' });
    });
  });

  describe('getStats', () => {
    it('should delegate to repository.getStats', async () => {
      const stats = {
        total: 10,
        PENDING: 5,
        UNDER_REVIEW: 3,
        APPROVED: 2,
        CANCELLED: 0,
      };

      mockRepository.getStats.mockResolvedValue(stats);

      const result = await service.getStats();

      expect(result).toEqual(stats);
      expect(mockRepository.getStats).toHaveBeenCalledOnce();
    });
  });

  describe('updateRequest', () => {
    it('should update allowed fields and updatedAt', async () => {
      const updatedRequest = createTestRequest({
        requestId: 'update-req-1',
        customer: { name: 'Updated Name', email: 'updated@example.com', phone: '11888888888' },
        description: 'Updated description',
        updatedAt: new Date('2024-01-02'),
      });

      mockRepository.updateFields.mockResolvedValue(updatedRequest);

      const result = await service.updateRequest('update-req-1', {
        customer: { name: 'Updated Name', email: 'updated@example.com', phone: '11888888888' },
        description: 'Updated description',
      });

      expect(result).toEqual(updatedRequest);
      expect(mockRepository.updateFields).toHaveBeenCalledWith('update-req-1', {
        customer: { name: 'Updated Name', email: 'updated@example.com', phone: '11888888888' },
        description: 'Updated description',
      });
    });

    it('should return null when request not found', async () => {
      mockRepository.updateFields.mockResolvedValue(null);

      const result = await service.updateRequest('non-existent', { description: 'test' });

      expect(result).toBeNull();
    });
  });

  describe('changeStatus', () => {
    const adminId = 'admin-123';

    describe('valid transitions', () => {
      it('should allow PENDING -> UNDER_REVIEW', async () => {
        const request = createTestRequest({ requestId: 'status-1', status: 'PENDING' });
        const updatedRequest = createTestRequest({ requestId: 'status-1', status: 'UNDER_REVIEW' });

        mockRepository.findByRequestId.mockResolvedValue(request);
        mockRepository.updateStatus.mockResolvedValue(updatedRequest);

        const result = await service.changeStatus('status-1', 'UNDER_REVIEW', adminId);

        expect(result).toEqual(updatedRequest);
        expect(mockRepository.updateStatus).toHaveBeenCalledWith(
          'status-1',
          'UNDER_REVIEW',
          expect.objectContaining({
            from: 'PENDING',
            to: 'UNDER_REVIEW',
            by: 'admin',
            adminId,
            at: expect.any(String),
          })
        );
      });

      it('should allow PENDING -> CANCELLED', async () => {
        const request = createTestRequest({ requestId: 'status-2', status: 'PENDING' });
        const updatedRequest = createTestRequest({ requestId: 'status-2', status: 'CANCELLED' });

        mockRepository.findByRequestId.mockResolvedValue(request);
        mockRepository.updateStatus.mockResolvedValue(updatedRequest);

        const result = await service.changeStatus('status-2', 'CANCELLED', adminId);

        expect(result).toEqual(updatedRequest);
      });

      it('should allow UNDER_REVIEW -> APPROVED', async () => {
        const request = createTestRequest({ requestId: 'status-3', status: 'UNDER_REVIEW' });
        const updatedRequest = createTestRequest({ requestId: 'status-3', status: 'APPROVED' });

        mockRepository.findByRequestId.mockResolvedValue(request);
        mockRepository.updateStatus.mockResolvedValue(updatedRequest);

        const result = await service.changeStatus('status-3', 'APPROVED', adminId);

        expect(result).toEqual(updatedRequest);
      });

      it('should allow UNDER_REVIEW -> CANCELLED', async () => {
        const request = createTestRequest({ requestId: 'status-4', status: 'UNDER_REVIEW' });
        const updatedRequest = createTestRequest({ requestId: 'status-4', status: 'CANCELLED' });

        mockRepository.findByRequestId.mockResolvedValue(request);
        mockRepository.updateStatus.mockResolvedValue(updatedRequest);

        const result = await service.changeStatus('status-4', 'CANCELLED', adminId);

        expect(result).toEqual(updatedRequest);
      });
    });

    describe('invalid transitions', () => {
      it('should reject APPROVED -> any', async () => {
        const request = createTestRequest({ requestId: 'status-5', status: 'APPROVED' });
        mockRepository.findByRequestId.mockResolvedValue(request);

        await expect(service.changeStatus('status-5', 'PENDING', adminId))
          .rejects.toThrow('Invalid status transition from APPROVED to PENDING');

        await expect(service.changeStatus('status-5', 'UNDER_REVIEW', adminId))
          .rejects.toThrow('Invalid status transition from APPROVED to UNDER_REVIEW');

        await expect(service.changeStatus('status-5', 'CANCELLED', adminId))
          .rejects.toThrow('Invalid status transition from APPROVED to CANCELLED');
      });

      it('should reject CANCELLED -> any', async () => {
        const request = createTestRequest({ requestId: 'status-6', status: 'CANCELLED' });
        mockRepository.findByRequestId.mockResolvedValue(request);

        await expect(service.changeStatus('status-6', 'PENDING', adminId))
          .rejects.toThrow('Invalid status transition from CANCELLED to PENDING');

        await expect(service.changeStatus('status-6', 'UNDER_REVIEW', adminId))
          .rejects.toThrow('Invalid status transition from CANCELLED to UNDER_REVIEW');

        await expect(service.changeStatus('status-6', 'APPROVED', adminId))
          .rejects.toThrow('Invalid status transition from CANCELLED to APPROVED');
      });

      it('should reject PENDING -> APPROVED (not direct)', async () => {
        const request = createTestRequest({ requestId: 'status-7', status: 'PENDING' });
        mockRepository.findByRequestId.mockResolvedValue(request);

        await expect(service.changeStatus('status-7', 'APPROVED', adminId))
          .rejects.toThrow('Invalid status transition from PENDING to APPROVED');
      });

      it('should reject UNDER_REVIEW -> PENDING (not allowed)', async () => {
        const request = createTestRequest({ requestId: 'status-8', status: 'UNDER_REVIEW' });
        mockRepository.findByRequestId.mockResolvedValue(request);

        await expect(service.changeStatus('status-8', 'PENDING', adminId))
          .rejects.toThrow('Invalid status transition from UNDER_REVIEW to PENDING');
      });
    });

    it('should return null when request not found', async () => {
      mockRepository.findByRequestId.mockResolvedValue(null);

      const result = await service.changeStatus('non-existent', 'UNDER_REVIEW', adminId);

      expect(result).toBeNull();
    });

    it('should record statusHistory with by=admin, adminId, timestamp', async () => {
      const request = createTestRequest({ requestId: 'status-9', status: 'PENDING' });
      const updatedRequest = createTestRequest({ requestId: 'status-9', status: 'UNDER_REVIEW' });

      mockRepository.findByRequestId.mockResolvedValue(request);
      mockRepository.updateStatus.mockResolvedValue(updatedRequest);

      await service.changeStatus('status-9', 'UNDER_REVIEW', adminId);

      expect(mockRepository.updateStatus).toHaveBeenCalledWith(
        'status-9',
        'UNDER_REVIEW',
        expect.objectContaining({
          from: 'PENDING',
          to: 'UNDER_REVIEW',
          by: 'admin',
          adminId,
          at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/),
        })
      );
    });
  });

  describe('addAttachment', () => {
    it('should reject when attachment count >= 5', async () => {
      mockRepository.countAttachments.mockResolvedValue(5);

      const file = {
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('%PDF-test'),
      };

      await expect(service.addAttachment('req-1', file))
        .rejects.toThrow('Maximum of 5 attachments per request');
    });

    it('should upload to storage, add metadata to repo, return attachment', async () => {
      mockRepository.countAttachments.mockResolvedValue(0);
      mockStorage.upload.mockResolvedValue(undefined);

      const updatedRequest = createTestRequest({
        requestId: 'attach-req-1',
        attachments: [createTestAttachment({ fileId: 'new-file-id' })],
      });
      mockRepository.addAttachment.mockResolvedValue(updatedRequest);

      const file = {
        originalName: 'document.pdf',
        mimeType: 'application/pdf',
        size: 2048,
        buffer: Buffer.from('%PDF-document'),
      };

      const result = await service.addAttachment('attach-req-1', file);

      expect(result).toEqual(expect.objectContaining({
        originalName: 'document.pdf',
        mimeType: 'application/pdf',
        size: 2048,
        fileId: expect.any(String),
        uploadedAt: expect.any(String),
      }));
      expect(mockStorage.upload).toHaveBeenCalled();
      expect(mockRepository.addAttachment).toHaveBeenCalled();
    });

    it('should rollback storage delete if repository addAttachment fails', async () => {
      mockRepository.countAttachments.mockResolvedValue(0);
      mockStorage.upload.mockResolvedValue(undefined);
      mockRepository.addAttachment.mockResolvedValue(null);

      const file = {
        originalName: 'fail.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('%PDF-fail'),
      };

      await expect(service.addAttachment('attach-req-2', file))
        .rejects.toThrow('Failed to add attachment');

      expect(mockStorage.delete).toHaveBeenCalled();
    });
  });

  describe('removeAttachment', () => {
    it('should return attachment and s3Key for compensation', async () => {
      const attachment = createTestAttachment({ fileId: 'file-to-remove' });
      const request = createTestRequest({
        requestId: 'remove-req-1',
        attachments: [attachment],
      });
      const updatedRequest = createTestRequest({ requestId: 'remove-req-1', attachments: [] });

      mockRepository.findByRequestId.mockResolvedValue(request);
      mockRepository.removeAttachment.mockResolvedValue(updatedRequest);

      const result = await service.removeAttachment('remove-req-1', 'file-to-remove');

      expect(result).toEqual({
        attachment,
        s3Key: 'requests/remove-req-1/file-to-remove.pdf',
      });
    });

    it('should return null when request not found', async () => {
      mockRepository.findByRequestId.mockResolvedValue(null);

      const result = await service.removeAttachment('non-existent', 'file-id');

      expect(result).toBeNull();
    });

    it('should return null when attachment not found', async () => {
      const request = createTestRequest({ requestId: 'remove-req-2', attachments: [] });
      mockRepository.findByRequestId.mockResolvedValue(request);

      const result = await service.removeAttachment('remove-req-2', 'non-existent-file');

      expect(result).toBeNull();
    });
  });

  describe('getSignedDownloadUrl', () => {
    it('should generate valid signed URL', async () => {
      const attachment = createTestAttachment({ fileId: 'signed-file' });
      const request = createTestRequest({
        requestId: 'signed-req-1',
        attachments: [attachment],
      });

      mockRepository.findByRequestId.mockResolvedValue(request);
      mockStorage.getSignedUrl.mockResolvedValue('https://storage.example.com/signed-url');

      const result = await service.getSignedDownloadUrl('signed-req-1', 'signed-file');

      expect(result).toBe('https://storage.example.com/signed-url');
      expect(mockStorage.getSignedUrl).toHaveBeenCalledWith(
        'requests/signed-req-1/signed-file.pdf',
        300
      );
    });

    it('should return null when request not found', async () => {
      mockRepository.findByRequestId.mockResolvedValue(null);

      const result = await service.getSignedDownloadUrl('non-existent', 'file-id');

      expect(result).toBeNull();
    });

    it('should return null when attachment not found', async () => {
      const request = createTestRequest({ requestId: 'signed-req-2', attachments: [] });
      mockRepository.findByRequestId.mockResolvedValue(request);

      const result = await service.getSignedDownloadUrl('signed-req-2', 'non-existent-file');

      expect(result).toBeNull();
    });
  });
});