# ADR-003: Internal Architecture — Modular Layered (Domain-Driven Light)

- **Status:** Proposed
- **Date:** 2026-12-07

## Context
Challenge permits any architecture. Must avoid "architecture theater" (Clean/Hexagonal by name without need).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Modular Layered (Domain-Driven Light)** | Clear layers (routes → services → repositories), domain logic isolated from transport/persistence, pragmatic for 4-6h, testable | Less formal than Clean/Hexagonal |
| Clean Architecture | Strong isolation, testable | Many interfaces/factories, boilerplate, time cost |
| Hexagonal Architecture | Ports/adapters, substitutable | Over-engineering for this scope |
| Flat/Route-handler-only | Fastest to write | Business logic leaks into routes, hard to test, violates challenge "server-side validation" expectation |

## Decision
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

## Rationale
- **Domain services** encapsulate business rules (status transitions, file limits) — testable in isolation
- **Repositories** abstract MongoDB/S3 — swap for tests, clear persistence boundary
- **Routes** are thin HTTP adapters — delegate to services
- **Shared contracts** (`packages/contracts`) define API boundary — runtime validation via Zod
- No interface-for-everything; only where substitution adds value (S3 adapter, repository)

## Consequences and Risks
- Clear dependency direction: `routes → services → repositories`
- Domain logic has no Fastify/MongoDB/S3 imports
- Easy to unit test services with in-memory repositories
- Risk: if not disciplined, services may leak persistence concerns — mitigated by code review

## Validation
- Unit tests for services use in-memory repository fakes
- No MongoDB/S3 imports in `services/` directory
- Routes are thin (< 30 lines each)