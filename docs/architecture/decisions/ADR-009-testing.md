# ADR-009: Testing Strategy

- **Status:** Proposed
- **Date:** 2026-12-07

## Layers
| Layer | Tool | Scope |
|-------|------|-------|
| **Unit (Domain)** | Vitest | Services (status transitions, file validation logic), repositories (with in-memory adapter) |
| **Integration (API)** | Vitest + Fastify `.inject()` | Full route → service → repository flow with real MongoDB (testcontainers or local test DB) |
| **Contract** | Vitest | Zod schema validation (request/response shapes) |
| **E2E (Critical flows)** | Playwright | Customer create → track; Admin login → list → detail → status change → upload |

## Priority (Timebox-Aware)
1. **Domain unit tests:** Status transition rules, file validation, token hashing
2. **API integration tests:** Create request, invalid transitions, pagination, auth middleware
3. **E2E:** One happy path per area (customer + admin)

## Test Database
- Separate MongoDB database: `escoramento_test`
- Cleanup via `beforeEach`/`afterEach` (delete collections)
- Or: MongoDB in-memory server for unit tests (`mongodb-memory-server`)

## Test Organization
```
apps/api/tests/
  unit/
    services/
      request-service.test.ts      # Status transitions, business rules
      file-service.test.ts         # Validation, S3 adapter mock
      auth-service.test.ts         # Token generation, bcrypt
    repositories/
      request-repository.test.ts   # With in-memory adapter
  integration/
    routes/
      public-requests.test.ts      # Create, track
      admin-requests.test.ts       # List, detail, edit, status, attachments
      admin-auth.test.ts           # Login, middleware
  contract/
    schemas.test.ts                # Zod validation edge cases

apps/web/tests/
  unit/
    components/                    # React component tests (if time)
  e2e/
    customer-flow.test.ts          # Create → confirmation → track
    admin-flow.test.ts             # Login → list → detail → status → upload
```

## Key Test Scenarios (from EXECUTION_BRIEF)

### Business Rules
- [ ] Valid transitions: PENDING→UNDER_REVIEW, PENDING→CANCELLED, UNDER_REVIEW→APPROVED, UNDER_REVIEW→CANCELLED
- [ ] Invalid transitions rejected: PENDING→APPROVED, UNDER_REVIEW→PENDING, APPROVED→any, CANCELLED→any
- [ ] Terminal states enforced

### Security
- [ ] Admin endpoints return 401 without valid JWT
- [ ] Public tracking returns no PII/attachments
- [ ] Token never logged, only hash stored
- [ ] File validation rejects malicious content (polyglot files, wrong magic bytes)

### API Behavior
- [ ] Pagination: page/limit respected, stable ordering, no duplicates/skips
- [ ] Status filter works correctly
- [ ] File count limit (5) enforced
- [ ] File size limit (10MB) enforced
- [ ] File type validation (magic bytes)

### Failure Modes
- [ ] S3 upload success + MongoDB fail → compensating delete
- [ ] MongoDB success + S3 delete fail → compensating re-add
- [ ] Concurrent status updates handled (optimistic locking)

## Validation
- `pnpm test` runs all tests in CI and locally
- Coverage threshold: 80% for services, 70% overall (aspirational)
- All tests pass in Docker containers
- E2E tests run against `docker compose up` environment