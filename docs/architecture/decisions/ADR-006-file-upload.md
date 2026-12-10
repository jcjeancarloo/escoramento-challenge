# ADR-006: File Upload & Storage Integration

- **Status:** Approved
- **Date:** 2026-12-10

## Requirements
- Max 5 files/request, 10MB/file, PDF/PNG/JPEG
- Validate content (magic bytes), not just MIME/extension
- Private storage objects, controlled access via signed URLs
- Local filesystem storage for development (no MinIO required)
- AWS S3 integration for production
- Consistency strategy for MongoDB/storage failures

## Root Cause of Upload Error
The error `An error was encountered in a non-retryable streaming request` was caused by `S3StorageAdapter.upload()` passing a Node.js `Readable` stream as `Body` to `PutObjectCommand` without `ContentLength`. When S3 returned any error (unreachable endpoint, missing bucket, bad credentials), AWS SDK v3 attempted to retry but could not rewind the stream, producing the non-retryable error. Contributing factors: `S3_ENDPOINT=http://minio:9000` unreachable from host, bucket never created, and generic catch blocks masking the original error with HTTP 500.

## Storage Driver Selection
Selected via `FILE_STORAGE_DRIVER` environment variable:
- `local` (development default): writes to `.data/attachments` (private, outside `public/`)
- `s3` (production): AWS SDK v3 `S3Client`, `S3_BUCKET` and `AWS_REGION` required, no silent fallback
- `memory` (tests only): in-memory fake

No MinIO in development. MinIO removed from `docker-compose.yaml`.

## Upload Flow
```
Client → POST /api/public/requests (multipart/form-data)
  → Validate all files upfront: count ≤ 5, each ≤ 10MB, magic bytes match PDF/PNG/JPEG
  → Create request in MongoDB (PENDING, with consultation token)
  → For each file: upload to storage with ContentLength, then persist attachment metadata
  → On storage success + MongoDB failure: compensating delete of storage object
  → Return attachment metadata (no storage key exposed)
```

## Validation
- **Size:** Fastify `multipart` limit (10MB), plus per-part check in `validateFile()`
- **Type:** `file-type` library on first 4KB buffer — checks magic bytes
- **Allowed MIME:** `application/pdf`, `image/png`, `image/jpeg`
- **Extension:** Derived from validated MIME, not user filename
- **Content:** Magic bytes verified against expected signatures (PDF: `%PDF`, PNG: `89 50 4E 47...`, JPEG: `FF D8 FF`)

## Access (Download/View)
- `GET /api/admin/requests/:id/attachments/:fileId` → returns signed URL (5 min expiry)
- `GET /api/public/requests/:requestId/attachments/:fileId?token=:token` → **NOT ALLOWED** (public tracking excludes attachments per requirements)
- Admin only for document access

## Storage Adapter Interface
```typescript
interface StorageAdapter {
  upload(key: string, data: Buffer | Readable, contentType: string, contentLength?: number): Promise<void>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expirySeconds: number): Promise<string>;
}
```

### LocalStorageAdapter (development default)
- Writes to `LOCAL_STORAGE_DIR` (default: `.data/attachments`)
- Creates directory on first upload
- Path traversal protection: resolves key under storage dir, rejects anything outside
- Unique keys independent of original filename; original name preserved in metadata only
- Idempotent delete (ENOENT is not an error)
- Binary content integrity preserved

### S3StorageAdapter (production)
- `@aws-sdk/client-s3` SDK v3
- Files ≤ 10 MB uploaded as Buffer with known `ContentLength` — avoids "non-retryable streaming request"
- Streaming (Readable without ContentLength) supported for larger payloads
- Private bucket, no public ACL
- Credentials via env vars or IAM role; `S3_ENDPOINT` optional for S3-compatible endpoints
- Throws explicitly if `AWS_REGION` or `S3_BUCKET` missing — no silent fallback to local

## MongoDB/Storage Consistency Strategy
| Failure Scenario | Strategy |
|------------------|----------|
| Storage upload OK, MongoDB `$push` fails | Compensating delete of storage object, return 500 |
| Storage upload fails | MongoDB not modified; request exists without attachment |
| Storage delete OK, MongoDB `$pull` fails | Log orphan; admin can retry delete |
| MongoDB `$pull` OK, storage delete fails | Log for manual cleanup; orphan object possible |

**No distributed transaction.** Compensating actions with logged orphan risk.

## Validation Tests
- Unit tests for file-type detection (valid/invalid PDF, PNG, JPEG)
- Unit tests for storage adapters (local binary integrity, S3 mock with ContentLength)
- Integration tests for full upload → metadata → download → delete flow
