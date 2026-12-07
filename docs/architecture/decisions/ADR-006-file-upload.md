# ADR-006: File Upload & S3 Integration

- **Status:** Proposed
- **Date:** 2026-12-07

## Requirements
- Max 5 files/request, 10MB/file, PDF/PNG/JPEG
- Validate content (magic bytes), not just MIME/extension
- Private S3 objects, controlled access via signed URLs
- Local mock: MinIO (S3-compatible)
- Consistency strategy for MongoDB/S3 failures

## Upload Flow
```
Client → POST /api/admin/requests/:id/attachments (multipart/form-data)
  → Validate: count ≤ 5, each ≤ 10MB, magic bytes match PDF/PNG/JPEG
  → Generate s3Key: `requests/{requestId}/{fileId}.{ext}`
  → Upload to S3 (streaming, no full buffer in memory)
  → On success: append attachment metadata to request document (atomic $push)
  → Return attachment metadata (no S3 key exposed)
```

## Validation
- **Size:** Fastify `multipart` limit (10MB), plus per-part check
- **Type:** `file-type` library on first 4KB buffer — checks magic bytes
- **Allowed MIME:** `application/pdf`, `image/png`, `image/jpeg`
- **Extension:** Derived from validated MIME, not user filename

## Access (Download/View)
- `GET /api/admin/requests/:id/attachments/:fileId` → returns signed URL (5 min expiry)
- `GET /api/public/requests/:requestId/attachments/:fileId?token=:token` → **NOT ALLOWED** (public tracking excludes attachments per requirements)
- Admin only for document access

## S3 Adapter (Port)
```typescript
interface StorageAdapter {
  upload(key: string, stream: Readable, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expirySeconds: number): Promise<string>;
}
```
- **Production:** `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`
- **Local/Tests:** MinIO (same SDK, different endpoint/credentials)
- **Unit tests:** In-memory fake adapter

## MongoDB/S3 Consistency Strategy
| Failure Scenario | Strategy |
|------------------|----------|
| S3 upload succeeds, MongoDB `$push` fails | **Compensating delete:** catch error, delete S3 object, return 500. Log orphan risk. |
| MongoDB `$push` succeeds, S3 upload fails | **Impossible:** S3 upload happens first. If S3 fails, MongoDB not modified. |
| S3 delete succeeds, MongoDB `$pull` fails | **Compensating re-upload not possible** (stream consumed). Log orphan, alert. Admin can retry delete. |
| MongoDB `$pull` succeeds, S3 delete fails | **Retry:** catch error, re-add metadata to MongoDB (compensating), return 500. Log for manual cleanup. |

**Documented limitation:** Orphaned S3 objects possible if compensation fails. Periodic cleanup job out of scope. Acceptable for challenge.

## Validation
- Unit tests for file-type detection with malicious files (PDF with PNG header, etc.)
- Integration tests for upload flow with MinIO
- E2E test for admin upload → list → download → delete