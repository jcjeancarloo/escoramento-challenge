# ADR-004: MongoDB Data Modeling

- **Status:** Proposed
- **Date:** 2026-12-07

## Context
MongoDB is mandatory. Must model requests, attachments, status history, consultation tokens.

## Access Patterns
1. Create request + attachments (single write)
2. Lookup by `requestId` + `consultationTokenHash` (public tracking)
3. Admin: paginated list filtered by status, sorted by `createdAt` desc
4. Admin: get request by ID with attachments
5. Admin: update request fields + status transition
6. Admin: add/remove/replace attachments
7. Status transition validation (read current → write new)

## Document Design

**Collection: `requests`**
```typescript
{
  _id: ObjectId,
  requestId: string,           // UUID v4, unique index
  consultationTokenHash: string, // bcrypt/scrypt hash of token, unique index
  status: RequestStatus,       // PENDING | UNDER_REVIEW | APPROVED | CANCELLED
  customer: {
    name: string,
    email: string,
    phone: string,
  },
  description: string,
  attachments: Attachment[],   // Embedded — max 5, small metadata only
  createdAt: Date,
  updatedAt: Date,
  statusHistory: StatusTransition[], // Embedded audit trail
}
```

**Attachment (embedded):**
```typescript
{
  fileId: string,              // UUID v4
  originalName: string,
  mimeType: string,            // Validated actual type
  size: number,
  s3Key: string,               // Server-generated key
  uploadedAt: Date,
}
```

**StatusTransition (embedded):**
```typescript
{
  from: RequestStatus,
  to: RequestStatus,
  at: Date,
  by: 'customer' | 'admin',    // Who initiated
  adminId?: string,            // If by admin
}
```

## Indexes
```javascript
// Unique lookups
db.requests.createIndex({ requestId: 1 }, { unique: true });
db.requests.createIndex({ consultationTokenHash: 1 }, { unique: true });

// Admin list: filter by status + sort by createdAt desc + pagination
db.requests.createIndex({ status: 1, createdAt: -1 });
```

## Embedding vs Referencing
- **Attachments embedded:** Max 5 per request, metadata only (no file content), always fetched with request — avoids `$lookup`, single read
- **Status history embedded:** Small, append-only, always shown with request detail
- **No separate collections needed** — keeps transactions simple (single document atomic updates)

## Concurrency
- Optimistic locking via `updatedAt` check on status transitions
- Single-document atomic updates for status + `updatedAt` + `statusHistory` push

## Validation
- Unique indexes prevent duplicate `requestId` / `consultationTokenHash`
- Compound index supports efficient paginated admin listing
- Embedded arrays stay small (max 5 attachments, ~10-20 status transitions)