import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, unlinkSync, statSync } from 'fs';
import { join } from 'path';
import { Readable } from 'stream';
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

export interface StorageAdapter {
  upload(key: string, data: Buffer | Readable, contentType: string, contentLength?: number): Promise<void>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expirySeconds: number): Promise<string>;
  download(key: string): Promise<{ stream: Readable; contentType: string; size: number } | null>;
}

/* ------------------------------------------------------------------ */
/*  AWS S3 adapter (SDK v3)                                           */
/* ------------------------------------------------------------------ */

export class S3StorageAdapter implements StorageAdapter {
  private client: S3Client;
  private bucket: string;

  constructor() {
    const region = process.env['AWS_REGION'];
    if (!region) {
      throw new Error('AWS_REGION is required when FILE_STORAGE_DRIVER=s3');
    }
    const bucket = process.env['S3_BUCKET'];
    if (!bucket) {
      throw new Error('S3_BUCKET is required when FILE_STORAGE_DRIVER=s3');
    }

    this.client = new S3Client({
      region,
      endpoint: process.env['S3_ENDPOINT'], // undefined => AWS public endpoint
      credentials: process.env['AWS_ACCESS_KEY_ID'] && process.env['AWS_SECRET_ACCESS_KEY']
        ? {
            accessKeyId: process.env['AWS_ACCESS_KEY_ID'],
            secretAccessKey: process.env['AWS_SECRET_ACCESS_KEY'],
          }
        : undefined, // fall back to IAM role / default credential chain
      forcePathStyle: process.env['S3_FORCE_PATH_STYLE'] === 'true',
    });
    this.bucket = bucket;
  }

  async upload(key: string, data: Buffer | Readable, contentType: string, contentLength?: number): Promise<void> {
    // Files <= 10 MB are already buffered; ContentLength is known.
    // Providing it avoids the AWS SDK "non-retryable streaming request" error
    // and allows retries to work correctly.
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: data,
      ContentType: contentType,
      ...(contentLength !== undefined ? { ContentLength: contentLength } : {}),
    }));
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    }));
  }

  async getSignedUrl(key: string, expirySeconds: number): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.client, command, { expiresIn: expirySeconds });
  }

  async download(key: string): Promise<{ stream: Readable; contentType: string; size: number } | null> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    try {
      const response = await this.client.send(command);
      const contentType = response.ContentType ?? 'application/octet-stream';
      const size = response.ContentLength ?? 0;
      const stream = response.Body as Readable;
      return { stream, contentType, size };
    } catch (err: unknown) {
      const e = err as { name?: string; code?: string };
      // NoSuchKey or NotFound means the object does not exist.
      if (e.name === 'NotFound' || e.code === 'NoSuchKey') {
        return null;
      }
      throw err;
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Local filesystem adapter (development default)                    */
/* ------------------------------------------------------------------ */

const LOCAL_STORAGE_DIR: string = String(process.env['LOCAL_STORAGE_DIR'] ?? join(process.cwd(), '.data', 'attachments'));

export class LocalStorageAdapter implements StorageAdapter {
  private dir: string;

  constructor() {
    this.dir = String(process.env['LOCAL_STORAGE_DIR'] ?? join(process.cwd(), '.data', 'attachments'));
    this.ensureDir();
  }

  private ensureDir(): void {
    if (!existsSync(this.dir)) {
      mkdirSync(this.dir, { recursive: true });
    }
  }

  private safeKeyPath(key: string): string {
    // Resolve to an absolute path under this.dir and reject anything outside it
    // (path traversal protection).
    const resolved = join(this.dir, key);
    const resolvedDir = this.dir.endsWith('/') ? this.dir : this.dir + '/';
    if (!resolved.startsWith(resolvedDir)) {
      throw new Error(`Invalid storage key: ${key}`);
    }
    return resolved;
  }

  async upload(key: string, data: Buffer | Readable, contentType: string, contentLength?: number): Promise<void> {
    this.ensureDir();
    const filePath = this.safeKeyPath(key);

    // Ensure parent directory exists
    const parentDir = join(filePath, '..');
    if (!existsSync(parentDir)) {
      mkdirSync(parentDir, { recursive: true });
    }

    if (Buffer.isBuffer(data)) {
      await new Promise<void>((resolve, reject) => {
        const ws = createWriteStream(filePath);
        ws.write(data);
        ws.end();
        ws.on('finish', resolve);
        ws.on('error', reject);
      });
    } else {
      await new Promise<void>((resolve, reject) => {
        const ws = createWriteStream(filePath);
        const rs = Readable.isReadable(data) ? data : Readable.from(data);
        rs.pipe(ws);
        ws.on('finish', resolve);
        ws.on('error', reject);
      });
    }
  }

  async delete(key: string): Promise<void> {
    const filePath = this.safeKeyPath(key);
    try {
      unlinkSync(filePath);
    } catch (err: unknown) {
      const e = err as NodeJS.ErrnoException;
      if (e.code === 'ENOENT') {
        // Idempotent: file already absent
        return;
      }
      throw err;
    }
  }

  async getSignedUrl(key: string, expirySeconds: number): Promise<string> {
    // Local storage has no concept of signed URLs; return a local path-based URL
    // that must be served by the controlled download endpoint.
    return `http://localhost:${process.env['PORT'] ?? 3001}/storage/${key}?expires=${expirySeconds}`;
  }

  async download(key: string): Promise<{ stream: Readable; contentType: string; size: number } | null> {
    const filePath = this.safeKeyPath(key);
    try {
      const stat = statSync(filePath);
      const stream = createReadStream(filePath);
      const contentType = 'application/octet-stream';
      return { stream, contentType, size: stat.size };
    } catch (err: unknown) {
      const e = err as NodeJS.ErrnoException;
      if (e.code === 'ENOENT') {
        return null;
      }
      throw err;
    }
  }

  async exists(key: string): Promise<boolean> {
    const filePath = this.safeKeyPath(key);
    try {
      statSync(filePath);
      return true;
    } catch (err: unknown) {
      const e = err as NodeJS.ErrnoException;
      if (e.code === 'ENOENT') return false;
      throw err;
    }
  }

  async listKeys(prefix: string): Promise<string[]> {
    const dirPath = String(join(this.dir, prefix));
    if (!existsSync(dirPath)) return [];
    const entries = readdirSync(dirPath, { recursive: true }) as string[];
    return entries.map((f) => String(join(prefix, f)));
  }

  clear(): void {
    // Remove all files under the storage directory (test helper)
    if (!existsSync(this.dir)) return;
    const entries = readdirSync(this.dir, { recursive: true }) as string[];
    for (const entry of entries) {
      try {
        unlinkSync(String(join(this.dir, entry)));
      } catch {
        // best effort
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/*  In-memory adapter (tests only)                                    */
/* ------------------------------------------------------------------ */

export class InMemoryStorageAdapter implements StorageAdapter {
  private store = new Map<string, { contentType: string; data: Buffer }>();

  async upload(key: string, data: Buffer | Readable, contentType: string, contentLength?: number): Promise<void> {
    const buffer = Buffer.isBuffer(data) ? data : await this.streamToBuffer(data);
    this.store.set(key, { contentType, data: buffer });
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async getSignedUrl(key: string, expirySeconds: number): Promise<string> {
    return `http://localhost:3001/storage/${key}?expires=${expirySeconds}`;
  }

  async download(key: string): Promise<{ stream: Readable; contentType: string; size: number } | null> {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }
    const stream = Readable.from(entry.data);
    return { stream, contentType: entry.contentType, size: entry.data.length };
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }

  clear(): void {
    this.store.clear();
  }

  private async streamToBuffer(stream: Readable): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
}
