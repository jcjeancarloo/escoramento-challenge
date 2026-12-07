# ADR-002: Backend Placement & Framework — Separate Fastify API

- **Status:** Proposed
- **Date:** 2026-12-07

## Context
Challenge allows: Next.js Route Handlers, separate Node.js API (Fastify/NestJS), or Go. Must justify choice.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Next.js Route Handlers** | Single deployment, no extra service, built-in | Business logic coupled to Next.js runtime, harder to test in isolation, API routes mixed with UI |
| **Separate Fastify API** | Clean separation, testable without Next.js, Fastify is fast/lightweight, excellent TypeScript support, schema validation with Zod | Two services to run, but Docker Compose handles this |
| Separate NestJS API | Opinionated structure, DI, modules | Heavier, more boilerplate, learning curve — overkill for this scope |
| Go API | Performance, single binary | Different language, adds complexity, no shared TypeScript contracts |

## Decision
**Separate Fastify API in `apps/api`.**

## Rationale
- **Testability:** Business logic, validation, state machine can be unit tested without HTTP server or Next.js runtime
- **Separation of concerns:** API is a clear bounded context; frontend consumes it as a client
- **Fastify advantages:** Native TypeScript, Zod integration via `fastify-type-provider-zod`, low overhead, schema-based validation, good plugin ecosystem
- **Deployment flexibility:** Can deploy frontend/backend independently later
- **Challenge fit:** "Node.js backend" — Fastify is idiomatic Node.js

## Consequences and Risks
- Two Docker services (`web`, `api`) + MongoDB + MinIO
- CORS configuration needed
- Shared `contracts` package for request/response schemas
- Slightly more operational complexity (but managed by Docker Compose)

## Validation
- `apps/api` starts independently with `pnpm dev`
- Unit tests run without Next.js runtime
- Integration tests use Fastify `.inject()`
- API contracts validated via Zod at runtime