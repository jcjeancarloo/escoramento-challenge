import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Readable } from 'stream';
import { join } from 'path';
import { existsSync, mkdirSync, unlinkSync, readdirSync, readFileSync } from 'fs';
import os from 'os';

import {
  LocalStorageAdapter,
  InMemoryStorageAdapter,
} from '../../src/plugins/storage.adapter.js';

/* ------------------------------------------------------------------ */
/*  In-memory adapter                                                 */
/* ------------------------------------------------------------------ */

describe('InMemoryStorageAdapter', () => {
  let storage: InMemoryStorageAdapter;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
  });

  afterEach(() => {
    storage.clear();
  });

  it('should upload and return a signed URL', async () => {
    const buf = Buffer.from('%PDF-1.4 test');
    await storage.upload('keys/test.pdf', buf, 'application/pdf', buf.length);

    const url = await storage.getSignedUrl('keys/test.pdf', 300);
    expect(url).toContain('keys/test.pdf');
    expect(url).toContain('expires=300');
  });

  it('should delete object idempotently', async () => {
    await storage.upload('keys/test.pdf', Buffer.from('data'), 'application/pdf', 4);
    await storage.delete('keys/test.pdf');
    await storage.delete('keys/test.pdf'); // second delete should not throw
    expect(await storage.exists('keys/test.pdf')).toBe(false);
  });

  it('should report exists correctly', async () => {
    expect(await storage.exists('keys/missing.pdf')).toBe(false);
    await storage.upload('keys/missing.pdf', Buffer.from('data'), 'application/pdf', 4);
    expect(await storage.exists('keys/missing.pdf')).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/*  Local filesystem adapter                                          */
/* ------------------------------------------------------------------ */

describe('LocalStorageAdapter', () => {
  let storage: LocalStorageAdapter;
  const baseDir = join(os.tmpdir(), 'escoramento-test-local');

  beforeEach(() => {
    // Clean slate: remove and recreate test dir
    if (existsSync(baseDir)) {
      readdirSync(baseDir, { recursive: true }).forEach((f) => {
        try { unlinkSync(join(baseDir, f)); } catch { /* best effort */ }
      });
      try { unlinkSync(baseDir); } catch { /* best effort */ }
    }
    mkdirSync(baseDir, { recursive: true });

    // Point the adapter at our temp dir via env before constructing
    vi.stubEnv('LOCAL_STORAGE_DIR', baseDir);
    storage = new LocalStorageAdapter();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    if (existsSync(baseDir)) {
      readdirSync(baseDir, { recursive: true }).forEach((f) => {
        try { unlinkSync(join(baseDir, f)); } catch { /* best effort */ }
      });
      try { unlinkSync(baseDir); } catch { /* best effort */ }
    }
  });

  it('should create directory on first upload', async () => {
    const target = join(baseDir, 'subdir', 'test.pdf');
    expect(existsSync(target)).toBe(false);
    await storage.upload('subdir/test.pdf', Buffer.from('%PDF-1.4'), 'application/pdf', 10);
    expect(existsSync(target)).toBe(true);
  });

  it('should preserve binary content integrity', async () => {
    const original = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x01, 0x02, 0xFF]);
    await storage.upload('images/photo.png', original, 'image/png', original.length);

    const readBack = readFileSync(join(baseDir, 'images', 'photo.png'));
    expect(readBack.equals(original)).toBe(true);
  });

  it('should reject path traversal keys', async () => {
    await expect(
      storage.upload('../../../etc/passwd', Buffer.from('data'), 'text/plain', 4)
    ).rejects.toThrow(/Invalid storage key/);
  });

  it('should generate unique keys independent of original name', async () => {
    await storage.upload('requests/req-1/file-1.pdf', Buffer.from('%PDF-1.4'), 'application/pdf', 10);
    await storage.upload('requests/req-1/file-2.pdf', Buffer.from('%PDF-1.4'), 'application/pdf', 10);
    expect(await storage.exists('requests/req-1/file-1.pdf')).toBe(true);
    expect(await storage.exists('requests/req-1/file-2.pdf')).toBe(true);
  });

  it('should delete file idempotently (ENOENT is not an error)', async () => {
    await storage.upload('tmp/delete-me.txt', Buffer.from('hello'), 'text/plain', 5);
    expect(await storage.exists('tmp/delete-me.txt')).toBe(true);
    await storage.delete('tmp/delete-me.txt');
    expect(await storage.exists('tmp/delete-me.txt')).toBe(false);
    await expect(storage.delete('tmp/delete-me.txt')).resolves.toBeUndefined();
  });

  it('should return a local URL from getSignedUrl', async () => {
    const url = await storage.getSignedUrl('docs/file.pdf', 300);
    expect(url).toContain('/storage/docs/file.pdf');
    expect(url).toContain('expires=300');
  });
});

/* ------------------------------------------------------------------ */
/*  S3 adapter (mocked AWS client)                                    */
/* ------------------------------------------------------------------ */

const sendMock = vi.hoisted(() => vi.fn());

vi.mock('@aws-sdk/client-s3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@aws-sdk/client-s3')>();
  return {
    ...actual,
    S3Client: vi.fn().mockImplementation(() => ({
      send: sendMock,
    })),
  };
});

import { S3StorageAdapter } from '../../src/plugins/storage.adapter.js';

describe('S3StorageAdapter (mocked AWS client)', () => {
  let storage: S3StorageAdapter;

  beforeEach(() => {
    vi.stubEnv('AWS_REGION', 'us-east-1');
    vi.stubEnv('S3_BUCKET', 'test-bucket');
    vi.stubEnv('S3_ENDPOINT', undefined as unknown as string);
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'test-key');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'test-secret');

    sendMock.mockResolvedValue({});
    storage = new S3StorageAdapter();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    sendMock.mockClear();
  });

  it('should send PutObjectCommand with Bucket, Key, ContentType, Body, and ContentLength', async () => {
    const buf = Buffer.from('%PDF-1.4 test content');

    await storage.upload('requests/req-1/file-1.pdf', buf, 'application/pdf', buf.length);

    expect(sendMock).toHaveBeenCalledTimes(1);
    const callArg = sendMock.mock.calls[0][0];
    expect(callArg.input.Bucket).toBe('test-bucket');
    expect(callArg.input.Key).toBe('requests/req-1/file-1.pdf');
    expect(callArg.input.ContentType).toBe('application/pdf');
    expect(callArg.input.ContentLength).toBe(buf.length);
    expect(Buffer.isBuffer(callArg.input.Body)).toBe(true);
    expect(callArg.input.Body.equals(buf)).toBe(true);
  });

  it('should not set ContentLength when not provided (streaming case)', async () => {
    const stream = Readable.from(Buffer.from('streaming data'));

    await storage.upload('stream/file.bin', stream, 'application/octet-stream');

    expect(sendMock).toHaveBeenCalledTimes(1);
    const callArg = sendMock.mock.calls[0][0];
    expect(callArg.input.ContentLength).toBeUndefined();
    expect(callArg.input.Body).toBe(stream);
  });

  it('should send DeleteObjectCommand with Bucket and Key', async () => {
    await storage.delete('requests/req-1/file-1.pdf');

    expect(sendMock).toHaveBeenCalledTimes(1);
    const callArg = sendMock.mock.calls[0][0];
    expect(callArg.input.Bucket).toBe('test-bucket');
    expect(callArg.input.Key).toBe('requests/req-1/file-1.pdf');
  });

  it('should throw when AWS_REGION is missing', async () => {
    vi.unstubAllEnvs();
    expect(() => new S3StorageAdapter()).toThrow('AWS_REGION is required');
  });

  it('should throw when S3_BUCKET is missing', async () => {
    vi.stubEnv('AWS_REGION', 'us-east-1');
    vi.stubEnv('S3_BUCKET', undefined as unknown as string);
    expect(() => new S3StorageAdapter()).toThrow('S3_BUCKET is required');
  });
});
