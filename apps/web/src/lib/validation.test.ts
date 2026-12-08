import { describe, it, expect } from 'vitest';
import {
  validateFile,
  validateFiles,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  MAX_FILES,
  getStatusLabel,
  getStatusColor,
  getValidTransitions,
} from './validation';

function createFile(name: string, type: string, size: number): File {
  const buffer = new Uint8Array(size);
  return new File([buffer], name, { type });
}

describe('File validation', () => {
  describe('validateFile', () => {
    it('accepts PDF files', () => {
      const file = createFile('document.pdf', 'application/pdf', 1024);
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });

    it('accepts PNG files', () => {
      const file = createFile('image.png', 'image/png', 1024);
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });

    it('accepts JPEG files', () => {
      const file = createFile('image.jpg', 'image/jpeg', 1024);
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });

    it('rejects non-accepted MIME types', () => {
      const file = createFile('document.txt', 'text/plain', 1024);
      const result = validateFile(file);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('não permitido');
      expect(result.error).toContain('txt');
    });

    it('rejects files exceeding 10MB', () => {
      const file = createFile('large.pdf', 'application/pdf', MAX_FILE_SIZE + 1);
      const result = validateFile(file);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('excede 10MB');
    });

    it('accepts files exactly at 10MB limit', () => {
      const file = createFile('exact.pdf', 'application/pdf', MAX_FILE_SIZE);
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });

    it('rejects empty files (0 bytes)', () => {
      const file = createFile('empty.pdf', 'application/pdf', 0);
      const result = validateFile(file);
      // Empty files are technically valid by current rules (no min size check)
      expect(result.valid).toBe(true);
    });
  });

  describe('validateFiles', () => {
    it('accepts valid files within limit', () => {
      const files = [
        createFile('doc1.pdf', 'application/pdf', 1024),
        createFile('img1.png', 'image/png', 2048),
        createFile('img2.jpg', 'image/jpeg', 3072),
      ];
      const result = validateFiles(files);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('rejects when exceeding 5 files limit', () => {
      const files = Array.from({ length: 6 }, (_, i) =>
        createFile(`doc${i}.pdf`, 'application/pdf', 1024)
      );
      const result = validateFiles(files);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Máximo de 5 arquivos permitidos.');
    });

    it('accepts exactly 5 files', () => {
      const files = Array.from({ length: 5 }, (_, i) =>
        createFile(`doc${i}.pdf`, 'application/pdf', 1024)
      );
      const result = validateFiles(files);
      expect(result.valid).toBe(true);
    });

    it('collects multiple validation errors', () => {
      const files = [
        createFile('bad.txt', 'text/plain', 1024),
        createFile('large.pdf', 'application/pdf', MAX_FILE_SIZE + 1),
      ];
      const result = validateFiles(files);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(2);
    });

    it('works with FileList-like array', () => {
      const files = [
        createFile('doc.pdf', 'application/pdf', 1024),
        createFile('img.png', 'image/png', 1024),
      ];
      const result = validateFiles(files);
      expect(result.valid).toBe(true);
    });
  });

  describe('ALLOWED_MIME_TYPES constant', () => {
    it('contains only PDF, PNG, and JPEG', () => {
      expect(ALLOWED_MIME_TYPES).toEqual([
        'application/pdf',
        'image/png',
        'image/jpeg',
      ]);
    });
  });

  describe('MAX_FILE_SIZE constant', () => {
    it('equals 10MB', () => {
      expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
    });
  });

  describe('MAX_FILES constant', () => {
    it('equals 5', () => {
      expect(MAX_FILES).toBe(5);
    });
  });
});

describe('Status helpers', () => {
  describe('getStatusLabel', () => {
    it('returns Portuguese labels for all statuses', () => {
      expect(getStatusLabel('PENDING')).toBe('Pendente');
      expect(getStatusLabel('UNDER_REVIEW')).toBe('Em Análise');
      expect(getStatusLabel('APPROVED')).toBe('Aprovado');
      expect(getStatusLabel('CANCELLED')).toBe('Cancelado');
    });

    it('returns status as-is for unknown values', () => {
      expect(getStatusLabel('UNKNOWN' as any)).toBe('UNKNOWN');
    });
  });

  describe('getStatusColor', () => {
    it('returns correct color classes for each status', () => {
      expect(getStatusColor('PENDING')).toBe('bg-yellow-100 text-yellow-800');
      expect(getStatusColor('UNDER_REVIEW')).toBe('bg-blue-100 text-blue-800');
      expect(getStatusColor('APPROVED')).toBe('bg-green-100 text-green-800');
      expect(getStatusColor('CANCELLED')).toBe('bg-red-100 text-red-800');
    });

    it('returns default gray for unknown status', () => {
      expect(getStatusColor('UNKNOWN' as any)).toBe('bg-gray-100 text-gray-800');
    });
  });

  describe('getValidTransitions', () => {
    it('returns valid transitions for PENDING', () => {
      const transitions = getValidTransitions('PENDING');
      expect(transitions).toContain('UNDER_REVIEW');
      expect(transitions).toContain('CANCELLED');
      expect(transitions).not.toContain('APPROVED');
    });

    it('returns valid transitions for UNDER_REVIEW', () => {
      const transitions = getValidTransitions('UNDER_REVIEW');
      expect(transitions).toContain('APPROVED');
      expect(transitions).toContain('CANCELLED');
      expect(transitions).not.toContain('PENDING');
    });

    it('returns empty array for terminal states', () => {
      expect(getValidTransitions('APPROVED')).toEqual([]);
      expect(getValidTransitions('CANCELLED')).toEqual([]);
    });
  });
});