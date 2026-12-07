# Architecture Proposal — Escoramento.com Technical Challenge

**Status:** Proposed for review  
**Date:** 2026-12-07  
**Author:** Senior Architect

---

## 1. Repository Discovery Summary

### Current State
- **Repository:** Empty — no application code, no `package.json`, no Docker configuration, no git history
- **Documentation only:** `README.md`, `PROJECT_SCOPE.md`, `EXECUTION_BRIEF.md`, `ENGINEERING_BAR.md`, `SYSTEM_DESIGN.md` (template), ADR template
- **Challenge PDF:** Available at `docs/source/Teste_Tecnico_Escoramento.pdf`

### Key Constraints from Challenge
| Constraint | Requirement |
|------------|-------------|
| Frontend | Next.js + TypeScript |
| Backend | Node.js or Go (same or separate repo) |
| Database | MongoDB (mandatory) |
| File Storage | AWS S3 (local mock/test adapter allowed) |
| API | REST with coherent contracts/status codes |
| Config | Environment variables, no secrets in Git |
| Tests | Automated tests for business rules + API flows |
| Deployment | Optional; local execution must be reproducible |

---

## 2. Requirements Analysis

### Functional Requirements

**Customer Area:**
1. Create request: name, email, phone, description
2. Attach up to 5 files (PDF, PNG, JPEG, ≤10MB each)
3. Receive confirmation + unique identifier for status lookup
4. Secure public status consultation (ID + high-entropy token)

**Administrative Area:**
1. Protected access (auth or documented simulation)
2. Server-paginated request list with status filter
3. View request details, customer data, documents
4. Edit registration data/description
5. Change status per business rules

**Business Rules:**
- Statuses: `PENDING`, `UNDER_REVIEW`, `APPROVED`, `CANCELLED`
- Transitions: `PENDING→UNDER_REVIEW`, `PENDING→CANCELLED`, `UNDER_REVIEW→APPROVED`, `UNDER_REVIEW→CANCELLED`
- `APPROVED`/`CANCELLED` are terminal
- Backend enforces transitions regardless of client
- Max 5 files/request, 10MB/file, PDF/PNG/JPEG only
- Validate file content/signature, not just MIME/extension
- Private storage by default, controlled access
- MongoDB/S3 consistency strategy for removal/replacement
- Server-side pagination with stable ordering
- `createdAt`/`updatedAt` persisted

### Non-Functional Requirements
- Security: admin protection, public tracking token, file validation, private S3
- Reproducible Docker environment (no local Node/MongoDB/S3 installs required)
- Meaningful automated tests
- Clear documentation: `Decisões técnicas`, `Uso de IA`, limitations

---

## 3. Architecture Decision Records

### ADR-001: Repository Organization — Monorepo with pnpm Workspaces

**Status:** Proposed  
**Date:** 2026-12-07

#### Context
Need to coordinate frontend (Next.js) and backend (Node.js) with shared types/contracts. Challenge permits monorepo or separate repos.

#### Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Monorepo (pnpm workspaces)** | Shared types/contracts, single `docker compose`, atomic commits, simpler CI | Slightly more config, but well-supported |
| Separate repositories | Independent deployment, clear boundaries | Duplicate config, contract drift risk, two Docker setups, more overhead |
| Monorepo + Turborepo | Build caching, task orchestration | Extra dependency, setup cost not justified for 4-6h exercise |

#### Decision
**Monorepo with pnpm workspaces, no Turborepo.**

Structure:
```
apps/
  web/          # Next.js frontend (customer + admin)
  api/          # Node.js backend API (Fastify)
packages/
  contracts/    # Shared Zod schemas + TypeScript types
  config/       # Shared ESLint/Prettier/TSConfig (if needed)
```

#### Rationale
- Single `docker compose up` for full stack
- Shared contracts prevent drift between frontend/backend
- pnpm workspaces are lightweight, native, zero-runtime-cost
- Turborepo adds setup complexity with marginal benefit for this scope
- Two apps (`web`, `api`) allow independent scaling/deployment later if needed

#### Consequences
- Need pnpm, Docker, docker-compose in CI/local
- Shared `contracts` package must be built before apps (handled by pnpm `--filter`)

---

### ADR-002: Backend Placement & Framework — Separate Fastify API

**Status:** Proposed  
**Date:** 2026-12-07

#### Context
Challenge allows: Next.js Route Handlers, separate Node.js API (Fastify/NestJS), or Go. Must justify choice.

#### Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Next.js Route Handlers** | Single deployment, no extra service, built-in | Business logic coupled to Next.js runtime, harder to test in isolation, API routes mixed with UI |
| **Separate Fastify API** | Clean separation, testable without Next.js, Fastify is fast/lightweight, excellent TypeScript support, schema validation with Zod | Two services to run, but Docker Compose handles this |
| Separate NestJS API | Opinionated structure, DI, modules | Heavier, more boilerplate, learning curve — overkill for this scope |
| Go API | Performance, single binary | Different language, adds complexity, no shared TypeScript contracts |

#### Decision
**Separate Fastify API in `apps/api`.**

#### Rationale
- **Testability:** Business logic, validation, state machine can be unit tested without HTTP server or Next.js runtime
- **Separation of concerns:** API is a clear bounded context; frontend consumes it as a client
- **Fastify advantages:** Native TypeScript, Zod integration via `fastify-type-provider-zod`, low overhead, schema-based validation, good plugin ecosystem
- **Deployment flexibility:** Can deploy frontend/backend independently later
- **Challenge fit:** "Node.js backend" — Fastify is idiomatic Node.js

#### Consequences
- Two Docker services (`web`, `api`) + MongoDB + MinIO
- CORS configuration needed
- Shared `contracts` package for request/response schemas

---

### ADR-003: Internal Architecture — Modular Layered (Domain-Driven Light)

**Status:** Proposed  
**Date:** 2026-12-07

#### Context
Challenge permits any architecture. Must avoid "architecture theater" (Clean/Hexagonal by name without need).

#### Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Modular Layered (Domain-Driven Light)** | Clear layers (routes → services → repositories), domain logic isolated from transport/persistence, pragmatic for 4-6h, testable | Less formal than Clean/Hexagonal |
| Clean Architecture | Strong isolation, testable | Many interfaces/factories, boilerplate, time cost |
| Hexagonal Architecture | Ports/adapters, substitutable | Over-engineering for this scope |
| Flat/Route-handler-only | Fastest to write | Business logic leaks into routes, hard to test, violates challenge "server-side validation" expectation |

#### Decision
**Modular Layered Architecture with Domain Services.**

Structure per app:
```
apps/api/src/
  routes/           # Fastify route handlers (thin, HTTP-only)
  services/         # Domain logic: RequestService, FileService, AuthService
  repositories/     # Data access: RequestRepository, FileRepository
  models/           # Domain entities + MongoDB documents
  validation/       # Zod schemas (re-exported from @escoramento/contracts)
  middleware/       # Auth, error handling, request logging
  plugins/          # Fastify plugins: MongoDB, S3, multipart
```

#### Rationale
- **Domain services** encapsulate business rules (status transitions, file limits) — testable in isolation
- **Repositories** abstract MongoDB/S3 — swap for tests, clear persistence boundary
- **Routes** are thin HTTP adapters — delegate to services
- **Shared contracts** (`packages/contracts`) define API boundary — runtime validation via Zod
- No interface-for-everything; only where substitution adds value (S3 adapter, repository)

#### Consequences
- Clear dependency direction: `routes → services → repositories`
- Domain logic has no Fastify/MongoDB/S3 imports
- Easy to unit test services with in-memory repositories

---

### ADR-004: MongoDB Data Modeling

**Status:** Proposed  
**Date:** 2026-12-07

#### Context
MongoDB is mandatory. Must model requests, attachments, status history, consultation tokens.

#### Access Patterns
1. Create request + attachments (single write)
2. Lookup by `requestId` + `consultationTokenHash` (public tracking)
3. Admin: paginated list filtered by status, sorted by `createdAt` desc
4. Admin: get request by ID with attachments
5. Admin: update request fields + status transition
6. Admin: add/remove/replace attachments
7. Status transition validation (read current → write new)

#### Document Design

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

#### Indexes
```javascript
// Unique lookups
db.requests.createIndex({ requestId: 1 }, { unique: true });
db.requests.createIndex({ consultationTokenHash: 1 }, { unique: true });

// Admin list: filter by status + sort by createdAt desc + pagination
db.requests.createIndex({ status: 1, createdAt: -1 });
```

#### Embedding vs Referencing
- **Attachments embedded:** Max 5 per request, metadata only (no file content), always fetched with request — avoids `$lookup`, single read
- **Status history embedded:** Small, append-only, always shown with request detail
- **No separate collections needed** — keeps transactions simple (single document atomic updates)

#### Concurrency
- Optimistic locking via `updatedAt` check on status transitions
- Single-document atomic updates for status + `updatedAt` + `statusHistory` push

---

### ADR-005: Authentication & Authorization

**Status:** Proposed  
**Date:** 2026-12-07

#### Context
Two distinct access patterns:
1. **Public tracking:** Customer receives `requestId` + `consultationToken` at creation; uses both to lookup status
2. **Admin area:** Protected, requires authentication

#### Public Tracking (Customer)
- On request creation: generate cryptographically random `consultationToken` (32 bytes, base64url)
- Store only `consultationTokenHash = await bcrypt.hash(token, 12)` in MongoDB
- Return raw token **once** in creation response (with clear warning: "save this, cannot be recovered")
- Lookup endpoint: `GET /api/public/requests/:requestId/track?token=:token`
- Verify: `await bcrypt.compare(token, doc.consultationTokenHash)`
- Response: only `requestId`, `status`, `createdAt`, `updatedAt` — **no PII, no attachments**

#### Admin Authentication
**Option: Simulated JWT with HS256 (documented as challenge simplification)**
- Single admin user configured via env: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` (bcrypt)
- Login: `POST /api/admin/auth/login` → returns HttpOnly, Secure, SameSite=Strict cookie with JWT
- JWT payload: `{ sub: 'admin', email: string, iat, exp }` (15min access, 7d refresh rotation)
- Middleware validates JWT on all `/api/admin/*` routes
- **Documented as simulated:** No registration, no password reset, no RBAC — sufficient for challenge scope
- Alternative considered: HTTP Basic Auth (simpler but less realistic), NextAuth (overhead)

#### Why Not Real Auth System
- Challenge: "simulated mechanism explicitly documented as challenge simplification"
- Timebox: 4-6 hours — building real auth (registration, reset, email verification) is out of scope
- Security bar: JWT with HttpOnly cookies + bcrypt meets "protected access" requirement

---

### ADR-006: File Upload & S3 Integration

**Status:** Proposed  
**Date:** 2026-12-07

#### Requirements
- Max 5 files/request, 10MB/file, PDF/PNG/JPEG
- Validate content (magic bytes), not just MIME/extension
- Private S3 objects, controlled access via signed URLs
- Local mock: MinIO (S3-compatible)
- Consistency strategy for MongoDB/S3 failures

#### Upload Flow
```
Client → POST /api/admin/requests/:id/attachments (multipart/form-data)
  → Validate: count ≤ 5, each ≤ 10MB, magic bytes match PDF/PNG/JPEG
  → Generate s3Key: `requests/{requestId}/{fileId}.{ext}`
  → Upload to S3 (streaming, no full buffer in memory)
  → On success: append attachment metadata to request document (atomic $push)
  → Return attachment metadata (no S3 key exposed)
```

#### Validation
- **Size:** Fastify `multipart` limit (10MB), plus per-part check
- **Type:** `file-type` library on first 4KB buffer — checks magic bytes
- **Allowed MIME:** `application/pdf`, `image/png`, `image/jpeg`
- **Extension:** Derived from validated MIME, not user filename

#### Access (Download/View)
- `GET /api/admin/requests/:id/attachments/:fileId` → returns signed URL (5 min expiry)
- `GET /api/public/requests/:requestId/attachments/:fileId?token=:token` → **NOT ALLOWED** (public tracking excludes attachments per requirements)
- Admin only for document access

#### S3 Adapter (Port)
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

#### MongoDB/S3 Consistency Strategy
| Failure Scenario | Strategy |
|------------------|----------|
| S3 upload succeeds, MongoDB `$push` fails | **Compensating delete:** catch error, delete S3 object, return 500. Log orphan risk. |
| MongoDB `$push` succeeds, S3 upload fails | **Impossible:** S3 upload happens first. If S3 fails, MongoDB not modified. |
| S3 delete succeeds, MongoDB `$pull` fails | **Compensating re-upload not possible** (stream consumed). Log orphan, alert. Admin can retry delete. |
| MongoDB `$pull` succeeds, S3 delete fails | **Retry:** catch error, re-add metadata to MongoDB (compensating), return 500. Log for manual cleanup. |

**Documented limitation:** Orphaned S3 objects possible if compensation fails. Periodic cleanup job out of scope. Acceptable for challenge.

---

### ADR-007: API Contracts & Shared Types

**Status:** Proposed  
**Date:** 2026-12-07

#### Strategy
- **Single source of truth:** `packages/contracts` — Zod schemas for all request/response bodies, query params, path params
- **Runtime validation:** Fastify uses `fastify-type-provider-zod` → automatic 400 on invalid input
- **Frontend:** Imports types from `contracts` for TypeScript safety; validates forms with same Zod schemas
- **No OpenAPI spec generation** — Zod schemas serve as contract; can add `zod-to-openapi` later if needed

#### Package Structure
```
packages/contracts/src/
  request.ts      # CreateRequestSchema, RequestResponseSchema, RequestListQuerySchema, etc.
  attachment.ts   # AttachmentSchema, UploadResponseSchema
  auth.ts         # LoginSchema, TokenResponseSchema
  tracking.ts     # TrackQuerySchema, TrackResponseSchema
  common.ts       # PaginationSchema, ErrorResponseSchema, StatusEnum
  index.ts        # Barrel export
```

#### Versioning
- Not needed for challenge (single deployable unit)
- If needed later: `/v1/` namespace in package, semver

---

### ADR-008: Docker Development Environment

**Status:** Proposed  
**Date:** 2026-12-07

#### Services
```yaml
services:
  mongodb:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]
    healthcheck: mongosh --eval "db.adminCommand('ping')"

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    ports: ["9000:9000", "9001:9001"]
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    volumes: [minio_data:/data]
    healthcheck: curl -f http://localhost:9000/minio/health/live

  api:
    build: ./apps/api
    ports: ["3001:3001"]
    environment: (from .env)
    depends_on: [mongodb, minio]
    healthcheck: curl -f http://localhost:3001/health

  web:
    build: ./apps/web
    ports: ["3000:3000"]
    environment: (from .env)
    depends_on: [api]
    healthcheck: curl -f http://localhost:3000

volumes:
  mongo_data:
  minio_data:
```

#### Key Points
- **No local Node.js/MongoDB/MinIO install required** — only Docker + docker-compose
- **MinIO over LocalStack:** Lighter, faster, pure S3 API, no AWS emulation overhead
- **Healthchecks** for proper startup ordering
- **Volumes** for data persistence across restarts
- **`.env.example`** documents all required variables
- **Commands in containers:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`

#### Dockerfiles
- **Multi-stage:** builder → runner (smaller production images)
- **Non-root user** in runner
- **pnpm** for fast, deterministic installs

---

### ADR-009: Testing Strategy

**Status:** Proposed  
**Date:** 2026-12-07

#### Layers
| Layer | Tool | Scope |
|-------|------|-------|
| **Unit (Domain)** | Vitest | Services (status transitions, file validation logic), repositories (with in-memory adapter) |
| **Integration (API)** | Vitest + Fastify `.inject()` | Full route → service → repository flow with real MongoDB (testcontainers or local test DB) |
| **Contract** | Vitest | Zod schema validation (request/response shapes) |
| **E2E (Critical flows)** | Playwright | Customer create → track; Admin login → list → detail → status change → upload |

#### Priority (Timebox-Aware)
1. **Domain unit tests:** Status transition rules, file validation, token hashing
2. **API integration tests:** Create request, invalid transitions, pagination, auth middleware
3. **E2E:** One happy path per area (customer + admin)

#### Test Database
- Separate MongoDB database: `escoramento_test`
- Cleanup via `beforeEach`/`afterEach` (delete collections)
- Or: MongoDB in-memory server for unit tests (`mongodb-memory-server`)

---

## 4. Proposed Directory Structure

```
escoramento-challenge/
├── .github/workflows/       # CI (optional, if time permits)
├── apps/
│   ├── api/                 # Fastify backend
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── repositories/
│   │   │   ├── models/
│   │   │   ├── validation/
│   │   │   ├── middleware/
│   │   │   ├── plugins/
│   │   │   ├── app.ts       # Fastify factory
│   │   │   └── main.ts      # Entry point
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/                 # Next.js frontend
│       ├── src/
│       │   ├── app/         # App Router pages
│       │   ├── components/
│       │   ├── lib/         # API client, utilities
│       │   └── styles/
│       ├── tests/
│       ├── Dockerfile
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   └── contracts/           # Shared Zod schemas + TS types
│       ├── src/
│       ├── package.json
│       └── tsconfig.json
├── docs/
│   ├── architecture/
│   │   ├── SYSTEM_DESIGN.md        # Updated from template
│   │   ├── decisions/
│   │   │   ├── ADR-001-monorepo.md
│   │   │   ├── ADR-002-backend-fastify.md
│   │   │   ├── ADR-003-architecture.md
│   │   │   ├── ADR-004-mongodb-model.md
│   │   │   ├── ADR-005-auth.md
│   │   │   ├── ADR-006-file-upload.md
│   │   │   ├── ADR-007-contracts.md
│   │   │   ├── ADR-008-docker.md
│   │   │   └── ADR-009-testing.md
│   │   └── ADR-TEMPLATE.md
│   ├── source/
│   │   └── Teste_Tecnico_Escoramento.pdf
│   ├── PROJECT_SCOPE.md
│   └── EXECUTION_BRIEF.md
├── .claude/
│   ├── CLAUDE.md
│   ├── ENGINEERING_BAR.md
│   └── agents/
├── docker-compose.yaml
├── .env.example
├── package.json              # Root workspace config
├── pnpm-workspace.yaml
├── turbo.json                # (if Turborepo added later)
├── README.md                 # Updated with setup/run/test docs
└── .gitignore
```

---

## 5. API Endpoint Summary

### Public (Customer)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/public/requests` | Create request + attachments |
| GET | `/api/public/requests/:requestId/track` | Status lookup (requires `token` query) |

### Admin (Protected)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/admin/auth/login` | Admin login (sets HttpOnly cookie) |
| POST | `/api/admin/auth/logout` | Clear cookie |
| GET | `/api/admin/requests` | Paginated list (`page`, `limit`, `status?`) |
| GET | `/api/admin/requests/:id` | Request detail with attachments |
| PATCH | `/api/admin/requests/:id` | Update customer fields + description |
| PATCH | `/api/admin/requests/:id/status` | Change status (validated transitions) |
| POST | `/api/admin/requests/:id/attachments` | Upload attachment(s) (multipart) |
| DELETE | `/api/admin/requests/:id/attachments/:fileId` | Remove attachment |
| GET | `/api/admin/requests/:id/attachments/:fileId` | Signed download URL |

---

## 6. Key Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Timebox (4-6h) exceeded | High | Missed requirements | Prioritize per EXECUTION_BRIEF §12; document partial work honestly |
| MongoDB/S3 consistency bugs | Medium | Data loss/orphans | Clear failure handling, logging, documented limitations |
| File validation bypass | Low | Security | Magic bytes + size enforced server-side; tests for malicious files |
| Auth simulation insufficient | Low | Evaluation penalty | Explicitly document as challenge simplification; JWT + HttpOnly is real enough |
| Docker env fails on evaluator machine | Medium | Cannot run | Test on clean machine; document prerequisites clearly |
| Contract drift frontend/backend | Low | Runtime errors | Single `contracts` package, CI typecheck |

---

## 7. Implementation Plan (Phased)

### Phase 0: Architecture Approval (This Document)
- Review and approve ADRs
- Gate 0: Architecture owner approves

### Phase 1: Foundation & Contracts (Parallel UX/QA prep)
1. Initialize monorepo: `pnpm-workspace.yaml`, root `package.json`, `turbo.json` (optional)
2. Create `packages/contracts` with all Zod schemas
3. Set up Docker Compose with MongoDB, MinIO
4. Scaffold `apps/api` (Fastify) + `apps/web` (Next.js)
5. Shared ESLint/Prettier/TSConfig in `packages/config`

### Phase 2: Backend Implementation
1. MongoDB connection plugin, repositories
2. Domain services: `RequestService` (state machine), `FileService` (validation + S3)
3. Auth service + JWT middleware
4. Routes: public (create, track), admin (auth, CRUD, status, attachments)
5. Unit + integration tests

### Phase 3: Frontend Implementation
1. Customer flow: create form → confirmation → track page
2. Admin flow: login → list (pagination/filter) → detail → edit → status actions → upload
3. Shared API client using `contracts` types
4. Accessibility: semantic HTML, focus states, labels, contrast

### Phase 4: Integration & QA
1. E2E tests for critical flows
2. Run lint, typecheck, tests, build in Docker
3. Verify from clean environment

### Phase 5: Documentation & Submission
1. Complete README: prerequisites, setup, run, test, env, API docs
2. `Decisões técnicas` section (from ADRs)
3. `Uso de IA` section
4. Known limitations + improvements
5. Final verification

---

## 8. Decisions Requiring Confirmation

| Decision | Options | Recommendation |
|----------|---------|----------------|
| Admin auth: simulated JWT vs HTTP Basic | JWT (HttpOnly cookie) vs Basic | **JWT** — more realistic, documented as simulated |
| Public tracking: ID+token vs signed URL | Token + hash vs signed URL with expiry | **Token + bcrypt hash** — simpler, meets "not guessable" |
| Status history: embedded vs separate collection | Embedded in request vs separate | **Embedded** — small, always needed with request |
| File replacement: allow or only add/remove | Replace = delete + add | **Allow replace** (delete old, add new) — same consistency handling |
| MinIO vs LocalStack | MinIO (lighter) vs LocalStack (more AWS-like) | **MinIO** — faster, simpler, pure S3 API |

---

## 9. Next Steps

1. **Review this proposal** — confirm or request changes to ADRs
2. **Gate 0 approval** — architecture owner signs off
3. **Begin Phase 1** — scaffold monorepo, contracts, Docker

---

*This proposal follows the challenge constraints, EXECUTION_BRIEF gates, and ENGINEERING_BAR quality standards. All decisions are justified by requirements and timebox, not personal preference.*