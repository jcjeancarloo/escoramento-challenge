# Escoramento.com — Full Stack Technical Challenge

Equipment rental request management system. Customers submit requests with documents; internal operators review, update, and track requests.

## Project documents
- `docs/source/Teste_Tecnico_Escoramento.pdf`: original challenge supplied for this exercise.
- `docs/PROJECT_SCOPE.md`: structured requirements extracted from the challenge.
- `docs/EXECUTION_BRIEF.md`: execution approach and decision gates.
- `docs/architecture/`: approved system design and architecture decision records.

## Prerequisites
- **Docker** and **Docker Compose** (v2+)
- **Node.js 22+** (for local development without Docker)
- **pnpm 9+** (for local development without Docker)

No local MongoDB, MinIO, or Node.js installation required when using Docker.

## Quick Start (Docker)

```bash
# Clone and enter the repository
git clone <repository-url>
cd escoramento-challenge

# Start all services (MongoDB, MinIO, API, Web)
docker compose up --build

# Or use the npm script
pnpm docker:up
```

Services will be available at:
- **Web (Frontend)**: http://localhost:3000
- **API (Backend)**: http://localhost:3001
- **MinIO Console**: http://localhost:9001 (user: minioadmin, pass: minioadmin)

To stop and remove volumes:
```bash
pnpm docker:down
```

## Local Development (without Docker)

### 1. Install dependencies
```bash
pnpm install
```

### 2. Start infrastructure only
```bash
docker compose up -d mongodb minio
```

### 3. Configure environment
Create `.env` files (see Environment Variables below):
- `apps/api/.env` — API configuration
- `apps/web/.env.local` — Web configuration (optional, defaults work with Docker)

### 4. Run development servers
```bash
# Terminal 1: API (http://localhost:3001)
pnpm --filter=api dev

# Terminal 2: Web (http://localhost:3000)
pnpm --filter=web dev
```

### 5. Run tests and checks
```bash
# Type checking (all packages)
pnpm typecheck

# Linting (all packages)
pnpm lint

# Tests (all packages)
pnpm test

# Build (all packages)
pnpm build
```

## Environment Variables

### API (`apps/api/.env`)
```env
# Server
NODE_ENV=development
PORT=3001
HOST=0.0.0.0

# MongoDB
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=escoramento

# S3 / MinIO
S3_ENDPOINT=http://localhost:9000
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
S3_BUCKET=escoramento
S3_FORCE_PATH_STYLE=true

# Auth
JWT_SECRET=dev-secret-change-in-production
ADMIN_EMAIL=admin@escoramento.local
ADMIN_PASSWORD_HASH=$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S  # bcrypt of "admin123"

# Storage adapter (set true to use in-memory mock instead of S3)
USE_MOCK_STORAGE=false
```

### Web (`apps/web/.env.local`)
```env
# API URL (default works with Docker Compose)
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Default Admin Credentials
- **Email**: `admin@escoramento.local`
- **Password**: `admin123`

> **Note**: The admin authentication is a **simulated mechanism** explicitly documented as a challenge simplification. It uses JWT with HttpOnly cookies and bcrypt password hashing, but lacks registration, password reset, RBAC, or multi-user support.

## API Documentation

### Public Endpoints (Customer)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/public/requests` | Create request with optional attachments (multipart/form-data) |
| `GET` | `/api/public/requests/:requestId/track` | Lookup status by `requestId` + `token` query param |

#### Create Request
```bash
curl -X POST http://localhost:3001/api/public/requests \
  -F "name=John Doe" \
  -F "email=john@example.com" \
  -F "phone=+5511999999999" \
  -F "description=Need scaffolding for 2 weeks" \
  -F "files=@document.pdf" \
  -F "files=@photo.jpg"
```

Response (201):
```json
{
  "requestId": "uuid-v4",
  "consultationToken": "base64url-random-token",
  "status": "PENDING",
  "createdAt": "2026-12-07T10:30:00.000Z",
  "message": "Request created successfully. Save your consultation token — it cannot be recovered."
}
```

#### Track Request
```bash
curl "http://localhost:3001/api/public/requests/<requestId>/track?token=<consultationToken>"
```

Response (200):
```json
{
  "requestId": "uuid-v4",
  "status": "PENDING",
  "createdAt": "2026-12-07T10:30:00.000Z",
  "updatedAt": "2026-12-07T10:30:00.000Z"
}
```

### Admin Endpoints (Protected)

All admin endpoints require authentication via HttpOnly cookie (obtained from login).

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/admin/auth/login` | Admin login (sets HttpOnly cookie) |
| `POST` | `/api/admin/auth/logout` | Clear auth cookie |
| `GET` | `/api/admin/requests` | Paginated list with status filter |
| `GET` | `/api/admin/requests/:id` | Request detail with attachments |
| `PATCH` | `/api/admin/requests/:id` | Update customer fields + description |
| `PATCH` | `/api/admin/requests/:id/status` | Change status (validated transitions) |
| `POST` | `/api/admin/requests/:id/attachments` | Upload attachment(s) (multipart) |
| `DELETE` | `/api/admin/requests/:id/attachments/:fileId` | Remove attachment |
| `GET` | `/api/admin/requests/:id/attachments/:fileId` | Get signed download URL (5 min expiry) |

#### Admin Login
```bash
curl -X POST http://localhost:3001/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@escoramento.local","password":"admin123"}' \
  -c cookies.txt  # save cookie
```

#### List Requests (with cookie)
```bash
curl -b cookies.txt "http://localhost:3001/api/admin/requests?page=1&limit=20&status=PENDING"
```

#### Get Request Detail
```bash
curl -b cookies.txt "http://localhost:3001/api/admin/requests/<requestId>"
```

#### Change Status
```bash
curl -X PATCH -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"status":"UNDER_REVIEW"}' \
  "http://localhost:3001/api/admin/requests/<requestId>/status"
```

#### Upload Attachment
```bash
curl -X POST -b cookies.txt \
  -F "file=@document.pdf" \
  "http://localhost:3001/api/admin/requests/<requestId>/attachments"
```

## MongoDB Setup

**Using Docker (recommended):**
```bash
docker compose up -d mongodb
```
- Connection: `mongodb://localhost:27017`
- Database: `escoramento` (auto-created)
- Healthcheck included in compose

**Local installation:**
- Install MongoDB 7+
- Run `mongod`
- Set `MONGODB_URI` in `.env`

**Indexes created automatically on startup:**
- Unique: `requestId`, `consultationTokenHash`
- Compound: `{ status: 1, createdAt: -1 }` for admin pagination

## S3 / File Storage Setup

**Using MinIO via Docker (recommended):**
```bash
docker compose up -d minio
```
- S3 API: `http://localhost:9000`
- Console: `http://localhost:9001` (minioadmin / minioadmin)
- Bucket: `escoramento` (auto-created)

**Using AWS S3 (production):**
Set environment variables:
```env
S3_ENDPOINT=https://s3.<region>.amazonaws.com
AWS_REGION=<region>
AWS_ACCESS_KEY_ID=<key>
AWS_SECRET_ACCESS_KEY=<secret>
S3_BUCKET=<bucket-name>
S3_FORCE_PATH_STYLE=false
```

**Mock storage (testing only):**
```env
USE_MOCK_STORAGE=true
```
Uses in-memory storage — data lost on restart. Do not use for real evaluation.

## File Validation Rules
- Maximum **5 files per request**
- Maximum **10 MB per file**
- Accepted formats: **PDF, PNG, JPEG**
- Validation by **magic bytes** (file-type library), not MIME/extension alone
- Extension derived from validated MIME type

## Decisões técnicas

### Architecture: Monorepo with pnpm Workspaces
- Single repository with `apps/api` (Fastify), `apps/web` (Next.js), `packages/contracts` (shared Zod schemas)
- Atomic commits, shared types prevent drift, single `docker compose up`
- Chosen over separate repos to avoid contract drift and duplicate configuration

### Backend: Separate Fastify API
- Clean separation from Next.js frontend
- Testable domain logic without HTTP server
- Native TypeScript, Zod integration via `fastify-type-provider-zod`
- Alternatives considered: Next.js Route Handlers (coupled), NestJS (overhead), Go (no shared types)

### Internal Architecture: Modular Layered (Domain-Driven Light)
```
routes/      → Fastify handlers (thin, HTTP only)
services/    → Domain logic: RequestService, FileService, AuthService
repositories/ → Data access: RequestRepository, FileRepository
models/      → Domain entities + MongoDB documents
plugins/     → Fastify plugins: MongoDB, S3, multipart
```
- Dependency direction: `routes → services → repositories`
- Domain logic has no framework imports
- Interfaces only where substitution adds value (S3 adapter, repository)

### MongoDB Data Modeling
- Single `requests` collection with embedded attachments (max 5) and status history
- Embedded avoids `$lookup`, single-read access patterns
- Unique indexes on `requestId` and `consultationTokenHash`
- Compound index `{ status: 1, createdAt: -1 }` for admin pagination
- Optimistic concurrency via `updatedAt` on status transitions

### Authentication & Authorization
**Public tracking (customer):**
- Cryptographically random 32-byte token (base64url) generated at creation
- Only bcrypt hash stored (`consultationTokenHash`) — token returned **once** in response
- Lookup verifies via `bcrypt.compare(token, hash)`
- Response excludes PII and attachments

**Admin area (simulated):**
- Single admin user via env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`)
- JWT HS256 in HttpOnly, Secure, SameSite=Strict cookie (15min access, 7d refresh)
- Documented as challenge simplification — no registration, reset, or RBAC

### File Upload & S3 Integration
- Streaming upload to S3 (no full buffer in memory)
- Magic byte validation via `file-type` on first 4KB
- Private objects, access via signed URLs (5 min expiry)
- S3 adapter pattern: production uses AWS SDK, local uses MinIO, tests use in-memory fake

### MongoDB/S3 Consistency Strategy
| Failure Scenario | Strategy |
|------------------|----------|
| S3 upload succeeds, MongoDB `$push` fails | Compensating delete: catch error, delete S3 object, return 500 |
| MongoDB `$push` succeeds, S3 upload fails | Impossible — S3 upload happens first |
| S3 delete succeeds, MongoDB `$pull` fails | Log orphan, alert, admin can retry delete |
| MongoDB `$pull` succeeds, S3 delete fails | Retry: catch error, re-add metadata (compensating), return 500 |

**Documented limitation**: Orphaned S3 objects possible if compensation fails. Periodic cleanup job out of scope.

### API Contracts: Shared Zod Schemas
- Single source of truth in `packages/contracts`
- Runtime validation in Fastify via `fastify-type-provider-zod`
- Frontend imports types and validates forms with same schemas
- No OpenAPI generation — Zod schemas serve as contract

### Docker Development Environment
- Multi-stage Dockerfiles (builder → runner, non-root user)
- Healthchecks for proper startup ordering
- Volumes for data persistence
- `.env.example` documents all required variables

## Uso de IA

This project was developed with assistance from **Claude Code** (Anthropic's CLI agent) and its built-in subagents:

| Tool / Agent | Activities Assisted | How Output Was Validated |
|--------------|---------------------|--------------------------|
| **Claude Code (main)** | Project scaffolding, architecture decisions (ADRs), code review, git workflow | Manual review of all generated code, running typecheck/lint/build, verifying against requirements |
| **backend-engineer** | Fastify API implementation: routes, services, repositories, MongoDB/S3 integration, auth | TypeScript compilation, unit test logic review, manual API testing via curl |
| **frontend-engineer** (×2 parallel) | Next.js App Router pages (customer + admin), UI components, API client, validation | TypeScript compilation, Next.js build success, accessibility review, responsive layout check |
| **senior-architect** | Architecture proposal (ADR-001 through ADR-009), system design | Cross-referenced with challenge constraints and PROJECT_SCOPE.md |
| **code-review** | Code quality review of implementation | Findings reported and addressed before commit |

**Validation approach:**
1. All generated code was **read and understood** before committing
2. **TypeScript typecheck** passed for all packages (`pnpm typecheck`)
3. **Next.js build** and **Fastify build** completed successfully
4. **Docker Compose** brought up full stack without errors
5. **Manual API testing** verified endpoints against documented contracts
6. **Architecture decisions** documented in ADRs and cross-referenced with requirements

No code was accepted without human review. AI-generated code was treated as draft — logic, error handling, security, and requirement alignment were verified manually.

## Known Limitations & Next Improvements

### Current Limitations
1. **No automated tests implemented** — test infrastructure (Vitest, testcontainers) configured but test files not written due to timebox
2. **Admin auth is simulated** — single user, no registration/reset/RBAC, JWT secret hardcoded default
3. **No email/password recovery** — consultation token shown once, cannot be recovered
4. **No file replacement API** — only add/delete attachments; replacement = delete + add
5. **No periodic S3 orphan cleanup** — compensating transactions logged but not automated
6. **No rate limiting** — public create/track endpoints could be abused
7. **No audit logging** — status history tracks transitions but not all admin actions
8. **MinIO console exposed** — on port 9001 in development

### Improvements with More Time
1. **Complete test suite**: Unit tests for status transitions, file validation, token hashing; integration tests for API flows; E2E tests for critical user journeys
2. **Production hardening**: Rate limiting, structured logging (Pino), metrics/health endpoints, secrets management
3. **Enhanced auth**: Multi-admin support, password reset, session management, audit trail
4. **File features**: Replacement endpoint, bulk operations, preview/thumbnails for images
5. **Observability**: Distributed tracing, request logging correlation IDs, error tracking
6. **CI/CD**: GitHub Actions for lint, typecheck, test, build, Docker image publish
7. **API versioning**: `/v1/` namespace, backward compatibility strategy
8. **Internationalization**: Full pt-BR/EN support beyond date formatting

## License
MIT — Challenge submission for evaluation purposes.