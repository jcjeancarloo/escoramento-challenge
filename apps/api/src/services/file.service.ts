import { fileTypeFromBuffer } from 'file-type';

export interface ValidatedFile {
  originalName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
}

export class FileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileValidationError';
  }
}

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'] as const;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

const MAGIC_BYTES: Record<string, Uint8Array[]> = {
  'application/pdf': [new Uint8Array([0x25, 0x50, 0x44, 0x46])],
  'image/png': [new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])],
  'image/jpeg': [new Uint8Array([0xFF, 0xD8, 0xFF])],
};

export async function validateFile(file: { originalName: string; buffer: Buffer; size: number }): Promise<ValidatedFile> {
  if (file.size > MAX_FILE_SIZE) {
    throw new FileValidationError(`File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`);
  }

  const typeResult = await fileTypeFromBuffer(file.buffer.subarray(0, 4096));
  if (!typeResult) {
    throw new FileValidationError('Unable to determine file type');
  }

  const detectedMime = typeResult.mime;
  if (!ALLOWED_MIME_TYPES.includes(detectedMime as typeof ALLOWED_MIME_TYPES[number])) {
    throw new FileValidationError(`File type ${detectedMime} not allowed. Allowed: PDF, PNG, JPEG`);
  }

  const expectedSignatures = MAGIC_BYTES[detectedMime];
  if (expectedSignatures) {
    const hasValidSignature = expectedSignatures.some(sig => 
      file.buffer.subarray(0, sig.length).equals(Buffer.from(sig))
    );
    if (!hasValidSignature) {
      throw new FileValidationError('File content does not match declared type');
    }
  }

  return {
    originalName: file.originalName,
    mimeType: detectedMime,
    size: file.size,
    buffer: file.buffer,
  };
}

export function validateFileCount(count: number): void {
  if (count > MAX_FILES) {
    throw new FileValidationError(`Maximum ${MAX_FILES} files per request`);
  }
}

export { ALLOWED_MIME_TYPES, MAX_FILE_SIZE, MAX_FILES };
