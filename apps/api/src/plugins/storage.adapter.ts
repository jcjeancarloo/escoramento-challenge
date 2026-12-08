import { Readable } from 'stream';
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export interface StorageAdapter {
  upload(key: string, stream: Readable, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expirySeconds: number): Promise<string>;
}

export class S3StorageAdapter implements StorageAdapter {
  private client: S3Client;
  private bucket: string;

  constructor() {
    this.client = new S3Client({
      region: process.env['AWS_REGION'] ?? 'us-east-1',
      endpoint: process.env['S3_ENDPOINT'],
      credentials: {
        accessKeyId: process.env['AWS_ACCESS_KEY_ID'] ?? 'minioadmin',
        secretAccessKey: process.env['AWS_SECRET_ACCESS_KEY'] ?? 'minioadmin',
      },
      forcePathStyle: process.env['S3_FORCE_PATH_STYLE'] === 'true',
    });
    this.bucket = process.env['S3_BUCKET'] ?? 'escoramento';
  }

  async upload(key: string, stream: Readable, contentType: string): Promise<void> {
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: stream,
      ContentType: contentType,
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
}

export class InMemoryStorageAdapter implements StorageAdapter {
  private store = new Map<string, { contentType: string; data: Buffer }>();

  async upload(key: string, stream: Readable, contentType: string): Promise<void> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    this.store.set(key, { contentType, data: Buffer.concat(chunks) });
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async getSignedUrl(key: string, expirySeconds: number): Promise<string> {
    return `http://localhost:3001/storage/${key}?expires=${expirySeconds}`;
  }

  clear(): void {
    this.store.clear();
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }
}
