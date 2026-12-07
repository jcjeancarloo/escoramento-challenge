# ADR-001: Repository Organization — Monorepo with pnpm Workspaces

- **Status:** Proposed
- **Date:** 2026-12-07

## Context
Need to coordinate frontend (Next.js) and backend (Node.js) with shared types/contracts. Challenge permits monorepo or separate repos.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Monorepo (pnpm workspaces)** | Shared types/contracts, single `docker compose`, atomic commits, simpler CI | Slightly more config, but well-supported |
| Separate repositories | Independent deployment, clear boundaries | Duplicate config, contract drift risk, two Docker setups, more overhead |
| Monorepo + Turborepo | Build caching, task orchestration | Extra dependency, setup cost not justified for 4-6h exercise |

## Decision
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

## Rationale
- Single `docker compose up` for full stack
- Shared contracts prevent drift between frontend/backend
- pnpm workspaces are lightweight, native, zero-runtime-cost
- Turborepo adds setup complexity with marginal benefit for this scope
- Two apps (`web`, `api`) allow independent scaling/deployment later if needed

## Consequences and Risks
- Need pnpm, Docker, docker-compose in CI/local
- Shared `contracts` package must be built before apps (handled by pnpm `--filter`)
- Slight learning curve if team unfamiliar with pnpm workspaces

## Validation
- `pnpm install` works at root
- `pnpm --filter=@escoramento/contracts build` produces types
- `docker compose up --build` starts all services