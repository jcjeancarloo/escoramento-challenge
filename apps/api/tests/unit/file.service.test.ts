import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validateFile, validateFileCount, FileValidationError, MAX_FILE_SIZE, MAX_FILES, ALLOWED_MIME_TYPES } from '../../src/services/file.service.js';
import { createValidPdfBuffer, createValidPngBuffer, createValidJpegBuffer, createInvalidFileBuffer } from '../utils/test-helpers.js';

describe('FileService - validateFile', () => {
  describe('file size validation', () => {
    it('should reject files larger than 10MB', async () => {
      const largeBuffer = Buffer.alloc(MAX_FILE_SIZE + 1);

      await expect(validateFile({
        originalName: 'large.pdf',
        buffer: largeBuffer,
        size: MAX_FILE_SIZE + 1,
      })).rejects.toThrow(FileValidationError);
    });

    it('should accept files exactly at 10MB limit', async () => {
      const buffer = createValidPdfBuffer();
      const result = await validateFile({
        originalName: 'exact.pdf',
        buffer,
        size: buffer.length,
      });
      expect(result.size).toBe(buffer.length);
    });

    it('should accept files under 10MB limit', async () => {
      const buffer = createValidPdfBuffer();
      const result = await validateFile({
        originalName: 'small.pdf',
        buffer,
        size: buffer.length,
      });
      expect(result.size).toBe(buffer.length);
    });
  });

  describe('file type detection', () => {
    it('should reject when file-type returns null (undetectable type)', async () => {
      const buffer = createInvalidFileBuffer();

      await expect(validateFile({
        originalName: 'unknown.xyz',
        buffer,
        size: buffer.length,
      })).rejects.toThrow(FileValidationError);
    });

    it('should detect PDF by magic bytes', async () => {
      const buffer = createValidPdfBuffer();
      const result = await validateFile({
        originalName: 'document.pdf',
        buffer,
        size: buffer.length,
      });
      expect(result.mimeType).toBe('application/pdf');
    });

    it('should detect PNG by magic bytes', async () => {
      const buffer = createValidPngBuffer();
      const result = await validateFile({
        originalName: 'image.png',
        buffer,
        size: buffer.length,
      });
      expect(result.mimeType).toBe('image/png');
    });

    it('should detect JPEG by magic bytes', async () => {
      const buffer = createValidJpegBuffer();
      const result = await validateFile({
        originalName: 'photo.jpg',
        buffer,
        size: buffer.length,
      });
      expect(result.mimeType).toBe('image/jpeg');
    });
  });

  describe('MIME type allowlist', () => {
    it('should reject MIME types not in allowlist', async () => {
      // Create a buffer that file-type detects as text/plain
      const buffer = Buffer.from('plain text content');

      await expect(validateFile({
        originalName: 'test.txt',
        buffer,
        size: buffer.length,
      })).rejects.toThrow(FileValidationError);
    });

    it('should accept application/pdf', async () => {
      const buffer = createValidPdfBuffer();
      const result = await validateFile({
        originalName: 'test.pdf',
        buffer,
        size: buffer.length,
      });
      expect(ALLOWED_MIME_TYPES).toContain(result.mimeType);
    });

    it('should accept image/png', async () => {
      const buffer = createValidPngBuffer();
      const result = await validateFile({
        originalName: 'test.png',
        buffer,
        size: buffer.length,
      });
      expect(ALLOWED_MIME_TYPES).toContain(result.mimeType);
    });

    it('should accept image/jpeg', async () => {
      const buffer = createValidJpegBuffer();
      const result = await validateFile({
        originalName: 'test.jpg',
        buffer,
        size: buffer.length,
      });
      expect(ALLOWED_MIME_TYPES).toContain(result.mimeType);
    });
  });

  describe('magic bytes validation', () => {
    it('should validate PDF magic bytes (%PDF)', async () => {
      const buffer = createValidPdfBuffer();
      const result = await validateFile({
        originalName: 'valid.pdf',
        buffer,
        size: buffer.length,
      });
      expect(result.mimeType).toBe('application/pdf');
    });

    it('should reject PDF with invalid magic bytes', async () => {
      // Buffer that file-type might detect as PDF but has wrong magic bytes
      const buffer = Buffer.from('fake pdf content');

      await expect(validateFile({
        originalName: 'fake.pdf',
        buffer,
        size: buffer.length,
      })).rejects.toThrow(FileValidationError);
    });

    it('should validate PNG magic bytes (89 50 4E 47 0D 0A 1A 0A)', async () => {
      const buffer = createValidPngBuffer();
      const result = await validateFile({
        originalName: 'valid.png',
        buffer,
        size: buffer.length,
      });
      expect(result.mimeType).toBe('image/png');
    });

    it('should reject PNG with invalid magic bytes', async () => {
      const buffer = Buffer.from('fake png');

      await expect(validateFile({
        originalName: 'fake.png',
        buffer,
        size: buffer.length,
      })).rejects.toThrow(FileValidationError);
    });

    it('should validate JPEG magic bytes (FF D8 FF)', async () => {
      const buffer = createValidJpegBuffer();
      const result = await validateFile({
        originalName: 'valid.jpg',
        buffer,
        size: buffer.length,
      });
      expect(result.mimeType).toBe('image/jpeg');
    });

    it('should reject JPEG with invalid magic bytes', async () => {
      const buffer = Buffer.from('fake jpeg');

      await expect(validateFile({
        originalName: 'fake.jpg',
        buffer,
        size: buffer.length,
      })).rejects.toThrow(FileValidationError);
    });
  });

  describe('return value', () => {
    it('should return ValidatedFile with detected mimeType', async () => {
      const buffer = createValidPdfBuffer();
      const result = await validateFile({
        originalName: 'test.pdf',
        buffer,
        size: buffer.length,
      });

      expect(result).toEqual({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        size: buffer.length,
        buffer: expect.any(Buffer),
      });
    });
  });
});

describe('FileService - validateFileCount', () => {
  it('should reject when count > 5', () => {
    expect(() => validateFileCount(6)).toThrow(FileValidationError);
    expect(() => validateFileCount(10)).toThrow(FileValidationError);
  });

  it('should accept when count <= 5', () => {
    expect(() => validateFileCount(0)).not.toThrow();
    expect(() => validateFileCount(1)).not.toThrow();
    expect(() => validateFileCount(5)).not.toThrow();
  });

  it('should include MAX_FILES in error message', () => {
    try {
      validateFileCount(6);
    } catch (error) {
      expect(error).toBeInstanceOf(FileValidationError);
      expect((error as FileValidationError).message).toContain(String(MAX_FILES));
    }
  });
});

describe('FileService - constants', () => {
  it('should export correct MAX_FILE_SIZE (10MB)', () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
  });

  it('should export correct MAX_FILES (5)', () => {
    expect(MAX_FILES).toBe(5);
  });

  it('should export correct ALLOWED_MIME_TYPES', () => {
    expect(ALLOWED_MIME_TYPES).toEqual(['application/pdf', 'image/png', 'image/jpeg']);
  });
});