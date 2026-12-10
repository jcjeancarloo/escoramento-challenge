import { vi } from 'vitest';
import { RequestDocument, RequestStatus, Attachment, StatusTransition } from '@escoramento/contracts';
import { ObjectId } from 'mongodb';

// Mock RequestRepository
export function createMockRepository() {
  return {
    insert: vi.fn(),
    findByRequestId: vi.fn(),
    findByProtocol: vi.fn(),
    findByRequestIdAndTokenHash: vi.fn(),
    findById: vi.fn(),
    findPaginated: vi.fn(),
    updateFields: vi.fn(),
    updateStatus: vi.fn(),
    addAttachment: vi.fn(),
    removeAttachment: vi.fn(),
    countAttachments: vi.fn(),
    getStats: vi.fn(),
    createIndexes: vi.fn(),
  };
}

// Mock StorageAdapter
export function createMockStorage() {
  return {
    upload: vi.fn(),
    delete: vi.fn(),
    getSignedUrl: vi.fn(),
  };
}

// Test data factories
export function createTestRequest(overrides: Partial<RequestDocument> = {}): RequestDocument {
  const now = new Date();
  return {
    _id: new ObjectId(),
    requestId: 'test-request-id',
    consultationTokenHash: '$2a$12$testhash',
    status: 'PENDING',
    customer: {
      name: 'Test Customer',
      email: 'test@example.com',
      phone: '11999999999',
    },
    description: 'Test description',
    attachments: [],
    createdAt: now,
    updatedAt: now,
    statusHistory: [
      {
        from: 'PENDING',
        to: 'PENDING',
        at: now.toISOString(),
        by: 'customer',
      },
    ],
    ...overrides,
  };
}

export function createTestAttachment(overrides: Partial<Attachment> = {}): Attachment {
  return {
    fileId: 'test-file-id',
    originalName: 'test.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    uploadedAt: new Date().toISOString(),
    ...overrides,
  };
}

export function createTestStatusTransition(overrides: Partial<StatusTransition> = {}): StatusTransition {
  return {
    from: 'PENDING',
    to: 'UNDER_REVIEW',
    at: new Date().toISOString(),
    by: 'admin',
    adminId: 'admin-123',
    ...overrides,
  };
}

export const VALID_STATUSES: RequestStatus[] = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'CANCELLED'];

export const VALID_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  PENDING: ['UNDER_REVIEW', 'CANCELLED'],
  UNDER_REVIEW: ['APPROVED', 'CANCELLED'],
  APPROVED: [],
  CANCELLED: [],
};

export function isValidTestTransition(from: RequestStatus, to: RequestStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

// Create valid file buffers for testing
export function createValidPdfBuffer(): Buffer {
  return Buffer.from('%PDF-1.4\n%Test PDF content');
}

// Create a minimal valid PNG buffer (1x1 pixel)
export function createValidPngBuffer(): Buffer {
  // PNG signature + IHDR chunk + IDAT chunk + IEND chunk
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // IHDR chunk: 13 bytes data + 4 bytes CRC
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(1, 0);   // width: 1
  ihdrData.writeUInt32BE(1, 4);   // height: 1
  ihdrData[8] = 8;                 // bit depth: 8
  ihdrData[9] = 2;                 // color type: 2 (RGB)
  ihdrData[10] = 0;                // compression: 0
  ihdrData[11] = 0;                // filter: 0
  ihdrData[12] = 0;                // interlace: 0

  const ihdrLength = Buffer.from([0x00, 0x00, 0x00, 0x0D]); // 13 bytes
  const ihdrType = Buffer.from('IHDR');
  const ihdrCrc = Buffer.from([0x0D, 0x0A, 0x1D, 0x0A]); // Precomputed CRC for this IHDR

  // IDAT chunk: minimal compressed data for 1x1 pixel
  const idatData = Buffer.from([0x08, 0xD7, 0x63, 0xF8, 0x0F, 0x00, 0x01, 0x01, 0x01, 0x00, 0x05, 0xC2, 0xD5, 0xB3]);
  const idatLength = Buffer.from([0x00, 0x00, 0x00, 0x0E]); // 14 bytes
  const idatType = Buffer.from('IDAT');
  const idatCrc = Buffer.from([0x7D, 0x0C, 0x3A, 0x5D]); // Precomputed CRC

  // IEND chunk
  const iendLength = Buffer.from([0x00, 0x00, 0x00, 0x00]);
  const iendType = Buffer.from('IEND');
  const iendCrc = Buffer.from([0xAE, 0x42, 0x60, 0x82]);

  return Buffer.concat([
    signature,
    ihdrLength, ihdrType, ihdrData, ihdrCrc,
    idatLength, idatType, idatData, idatCrc,
    iendLength, iendType, iendCrc,
  ]);
}

// Create a minimal valid JPEG buffer
export function createValidJpegBuffer(): Buffer {
  // JPEG SOI + APP0 + DQT + SOF0 + DHT + SOS + EOI
  return Buffer.from([
    0xFF, 0xD8, // SOI
    0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, // APP0
    0xFF, 0xDB, 0x00, 0x43, 0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12, 0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20, 0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29, 0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32, 0x3C, 0x2E, 0x33, 0x34, 0x32, // DQT
    0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, // SOF0
    0xFF, 0xC4, 0x00, 0x1F, 0x00, 0x00, 0x01, 0x05, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0A, 0x0B, // DHT
    0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, // SOS
    0xFF, 0xD9 // EOI
  ]);
}

export function createInvalidFileBuffer(): Buffer {
  return Buffer.from('invalid content');
}

// Environment setup for tests
export function setupTestEnv() {
  process.env['JWT_SECRET'] = 'test-secret-key-for-testing-only';
  process.env['ADMIN_EMAIL'] = 'admin@test.local';
  process.env['ADMIN_PASSWORD_HASH'] = '$2a$12$testhash'; // bcrypt hash of 'admin123'
  process.env['FILE_STORAGE_DRIVER'] = 'local';
  process.env['LOCAL_STORAGE_DIR'] = '/tmp/escoramento-test-attachments';
  process.env['MONGODB_URI'] = 'mongodb://localhost:27017';
  process.env['MONGODB_DB'] = 'escoramento_test';
}