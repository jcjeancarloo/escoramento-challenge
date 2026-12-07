# ADR-007: API Contracts & Shared Types

- **Status:** Proposed
- **Date:** 2026-12-07

## Strategy
- **Single source of truth:** `packages/contracts` — Zod schemas for all request/response bodies, query params, path params
- **Runtime validation:** Fastify uses `fastify-type-provider-zod` → automatic 400 on invalid input
- **Frontend:** Imports types from `contracts` for TypeScript safety; validates forms with same Zod schemas
- **No OpenAPI spec generation** — Zod schemas serve as contract; can add `zod-to-openapi` later if needed

## Package Structure
```
packages/contracts/src/
  request.ts      # CreateRequestSchema, RequestResponseSchema, RequestListQuerySchema, etc.
  attachment.ts   # AttachmentSchema, UploadResponseSchema
  auth.ts         # LoginSchema, TokenResponseSchema
  tracking.ts     # TrackQuerySchema, TrackResponseSchema
  common.ts       # PaginationSchema, ErrorResponseSchema, StatusEnum
  index.ts        # Barrel export
```

## Versioning
- Not needed for challenge (single deployable unit)
- If needed later: `/v1/` namespace in package, semver

## Benefits
- Zero contract drift between frontend/backend
- Runtime validation at API boundary (not just TypeScript compile-time)
- Single place to change request/response shapes
- Frontend forms use same validation schemas as backend

## Validation
- `pnpm --filter=@escoramento/contracts typecheck` passes
- Backend returns 400 for invalid payloads (tested)
- Frontend TypeScript compiles with contract types