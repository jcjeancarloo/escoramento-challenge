# Execution Brief — Escoramento.com Full Stack Technical Challenge

**Purpose:** guide the work from repository discovery through a defensible technical submission, from repository discovery to a defensible submission.

**Product/domain:** request intake and internal management for an equipment-rental company.

**Important:** this is a candidate exercise, not an invitation to build a production platform. The challenge suggests **4–6 hours** and explicitly says a production-ready product is not expected. Optimize for correctness, security fundamentals, a coherent architecture, reproducible execution, meaningful tests, and the ability of the candidate to explain every material decision.

---

## 1. Mission and outcome

Deliver one working Full Stack application that satisfies the challenge's mandatory requirements and can be run locally by an evaluator by following the README.

The solution must demonstrate:

- clear understanding of the requirements and business rules;
- sound technical judgment under explicit constraints;
- secure handling of customer request tracking, administrative access, and uploaded documents;
- correct server-side validation and persistence;
- meaningful automated tests;
- maintainable and appropriately structured code;
- transparent documentation of architecture, trade-offs, AI usage, and limitations.

Do not optimize for code volume, architectural fashion, number of abstractions, number of abstractions, or visual polish at the expense of the required flows.

## 2. Sources of truth and precedence

Use the following precedence when instructions conflict:

1. **The supplied challenge PDF** (`Teste_Tecnico_Escoramento.pdf`) defines the evaluator's mandatory requirements and constraints.
2. **The actual repository** defines existing implementation, conventions, dependencies, and user changes that must be preserved.
3. **Project instructions and approved decisions** in the repository define project-specific constraints once validated.
4. **The universal `ENGINEERING_BAR.md`** defines the quality expectations shared by all contributors, when installed in the repository (expected path: `.claude/ENGINEERING_BAR.md`).
5. **This brief** coordinates execution and highlights requirements; it does not silently override the PDF or actual repository facts.

If a conflict or material ambiguity remains, report it as `NEEDS_DECISION`. Do not invent a business rule or silently change a mandatory technology.

All contributors must consult the repository's `CLAUDE.md`, relevant project instructions, this brief, and the shared Engineering Bar before working. If an expected file is missing, report that fact rather than pretending it was read.

## 3. Mandatory challenge constraints

These constraints come from the challenge and are not architecture preferences:

- Frontend: **Next.js with TypeScript**.
- Backend: **Node.js or Golang**. It may be in the same repository or a separate one.
- Database: **MongoDB**.
- File storage: **AWS S3**. A testable local abstraction/mock is allowed, but an S3 implementation or demonstrable S3 integration must exist.
- API: HTTP/REST with coherent contracts and status codes.
- Configuration through environment variables; no secrets committed to Git.
- Automated tests for business rules and at least some relevant API flows.
- Deploy is optional. Reproducible local execution and documentation are required.
- Do not use real personal data or commit real AWS credentials.

The challenge explicitly permits the candidate to choose libraries and repository organization, as long as material choices are justified. It does not require microservices, a specific Node.js framework, an ORM/ODM, or a specific architecture pattern.

## 4. Mandatory product scope

### 4.1 Customer area

1. Create a request with:
   - name;
   - email;
   - phone;
   - description of the need.
2. Attach up to **5 files** to one request.
3. Show creation confirmation and an identifier that can be used to consult status.
4. Allow the customer to consult status through a secure mechanism selected and documented by the candidate. An identifier plus a separate high-entropy consultation token is a reasonable option.

### 4.2 Administrative area

1. Provide a protected administrative area using authentication or a simulated authentication mechanism that is explicitly documented as simulated.
2. List requests with **server-side pagination** and status filtering.
3. View a request's details, customer data, and documents.
4. Edit permitted registration fields and the description.
5. Change request status according to the business rules below.

### 4.3 API and persistence

Provide REST endpoints or equivalent documented REST resources for:

- request creation;
- public status lookup;
- administrative list and detail;
- request editing;
- status change;
- document upload, listing/access, and removal/replacement as supported by the UI.

Validate inputs on the server. Persist requests and attachment metadata in MongoDB. Store file contents in S3 or through a clearly identified local/test adapter.

## 5. Mandatory business rules

### 5.1 Request lifecycle

- Every request receives a unique identifier.
- Initial status: `PENDING`.
- Allowed statuses: `PENDING`, `UNDER_REVIEW`, `APPROVED`, `CANCELLED`.
- Allowed transitions:
  - `PENDING` → `UNDER_REVIEW`;
  - `PENDING` → `CANCELLED`;
  - `UNDER_REVIEW` → `APPROVED`;
  - `UNDER_REVIEW` → `CANCELLED`.
- `APPROVED` and `CANCELLED` are terminal states for this challenge.
- A cancelled request cannot be approved.
- An approved request cannot return to pending.
- The backend must enforce these transitions regardless of which client calls the API.

The architecture design may propose a domain model and concurrency strategy, but must preserve these externally visible rules.

### 5.2 Attachments

- Maximum: **5 files per request**.
- Suggested maximum: **10 MB per file**.
- Accepted formats: PDF, PNG, JPEG.
- Do not trust only the filename, extension, or browser-provided `Content-Type`.
- Validate size and inspect file content/signature with an appropriate library or method.
- Objects must not be publicly accessible without a deliberate, justified reason. Default to private storage and controlled access.
- The MongoDB/S3 consistency strategy for removal or replacement must be implemented or clearly explained. A distributed transaction is not required.

### 5.3 Data and pagination

- Store `createdAt` and `updatedAt` consistently.
- Pagination must happen on the server/database, not by loading every request into the browser.
- Define stable ordering for paginated results. Avoid unstable pagination where records can appear twice or be skipped during ordinary changes; explain any simplification chosen for the exercise.

## 6. architecture ownerure: decisions delegated to the architecture owner

**Do not preselect the backend framework or architecture pattern in this brief.** The architecture owner owns those decisions after inspecting the actual repository and challenge constraints.

The architecture owner has autonomy to choose frameworks, libraries, internal boundaries, and repository organization, provided mandatory requirements are met and material decisions are justified by the actual problem. Familiarity, popularity, or personal preference alone are not sufficient justification.

### 6.1 Monorepo and Turborepo — proposed direction to evaluate

A monorepo using workspaces and potentially Turborepo is one option worth evaluating for coordinating frontend/backend work and sharing communication contracts. Treat it as a **proposal to evaluate, not an unchangeable requirement**.

The architecture phase must decide and document:

- whether a monorepo is beneficial for this repository and timebox;
- whether Turborepo adds useful task orchestration/caching relative to its setup cost;
- whether pnpm workspaces (or another workspace manager) are appropriate;
- which packages, if any, should be shared;
- how package boundaries prevent unwanted coupling.

A possible shape, only if approved, is:

```text
apps/
  web/                    # Next.js customer and admin interfaces
  api/                    # only if a separately deployed API is chosen
packages/
  contracts/              # API schemas/types only when useful
  config/                 # shared tooling configuration, if justified
  typescript-config/      # shared TS config, if useful
```

Do not create packages only to fill this tree. The final structure must reflect the selected architecture.

### 6.2 Backend placement and framework — explicit decision required

Compare the relevant options rather than assuming one:

- Next.js Route Handlers / server-side application code in the Next.js application;
- a separate Node.js API (for example Fastify or NestJS);
- Golang backend, which the challenge permits, if there is a concrete reason to select it.

The architecture owner must choose the simplest option that satisfies the requirements and provides appropriate separation, testability, and maintainability for this exercise.

For the selected option, discuss only the material trade-offs, such as:

- whether frontend and backend need independent deployment or scaling;
- how authentication and authorization are enforced on the server;
- whether the business/application layer can be tested without the Next.js runtime or HTTP server;
- operational and setup cost;
- how API contracts are documented and validated;
- whether an additional service/framework is justified by this scope.

Do not choose a separate API merely because it is considered more enterprise-like. Do not place all business logic in UI components or thin route handlers merely because Next.js can host server code.

### 6.3 architecture ownerure pattern — explicit decision required

Evaluate whether the code needs a lightweight modular structure, layered architecture, Clean architecture ownerure, Hexagonal architecture ownerure, or another approach.

Rules:

- Do not impose Clean architecture ownerure by name or create abstractions for their own sake.
- Protect meaningful business rules from transport and persistence concerns.
- Keep dependencies pointing in a deliberate direction.
- Introduce ports/interfaces where they provide meaningful substitution, isolation, or testability (for example storage), not mechanically for every class/function.
- Explain how the chosen structure remains understandable within a 4–6 hour challenge.

### 6.4 MongoDB model and data access

MongoDB is a mandatory challenge constraint. Do not replace it with PostgreSQL in the submitted implementation.

The architecture owner must inspect the actual access patterns and decide:

- request document shape;
- whether attachment metadata should be embedded or referenced;
- indexes required for identifier lookup, status filtering, sorting, and pagination;
- uniqueness constraints and query patterns;
- ODM/driver choice and validation boundaries;
- update/concurrency semantics where relevant.

Do not claim MongoDB is inherently unsuitable because the data has relationships. Conversely, do not force a document model that makes the current invariants difficult to preserve. The solution should model this challenge, not an imagined future equipment-rental ERP.

A relational database alternative may be discussed in an ADR or README only if it helps explain trade-offs. It must not displace MongoDB in the implementation.

### 6.5 Shared types and API contracts

If the monorepo is selected, the architecture owner must decide whether and how to share contracts between web and API.

- Prefer a clear, versionable source of truth for request/response schemas.
- Runtime validation must occur at trust boundaries, especially in the backend.
- TypeScript compile-time types alone are not runtime validation.
- Avoid leaking MongoDB documents, persistence models, or internal domain entities directly into the public API contract.
- Shared schemas (for example Zod) can be appropriate, but compare them with an OpenAPI-first approach if material.
- Do not duplicate the same contract independently in frontend and backend.

### 6.6 Material decisions and ADRs

Create concise ADRs only for decisions with meaningful consequences. Each ADR should include:

- context and constraints;
- plausible options considered;
- chosen decision;
- reasons and trade-offs;
- consequences and risks;
- validation still required.

At minimum, decide and document: backend placement/framework, application architecture, repository/workspace approach, MongoDB data modeling/access, authentication/tracking mechanism, and file upload/consistency strategy. A compact decision table may replace separate ADR files if that is clearer and faster.

### 6.7 Avoid architecture theater

Do not add the following without evidence of need:

- microservices;
- message brokers or queues;
- Redis or distributed caching;
- Kubernetes;
- event sourcing or CQRS;
- elaborate RBAC/identity infrastructure;
- generic plugin systems;
- excessive repositories/interfaces/factories;
- separate deployments for components that do not need independent operation.

The architecture owner may recommend one of these only when a concrete requirement justifies it, and must account for implementation and operational cost.

## 7. Security and reliability expectations

These are expected quality requirements for the challenge, not a demand for a complete production security program.

### 7.1 Public tracking

- Use a consultation mechanism that is not guessable (for example, request ID plus a cryptographically random token).
- If a token is used, store only a secure hash/digest when practical; do not log the raw token.
- Show the raw token only at the appropriate time (typically once at creation) and explain recovery limitations.
- Public lookup returns only the fields needed to identify the request and show its status. Do not expose customer PII or attachment access.
- Apply basic abuse protection proportional to the scope; document what is and is not implemented.

### 7.2 Administrative protection

- All administrative API operations must verify authentication/authorization server-side.
- Hiding links or protecting only frontend routes is insufficient.
- A simulated authentication mechanism is allowed by the challenge, but must be explicitly identified and documented as a challenge simplification, not production identity management.
- Keep passwords/tokens/session secrets out of source control and logs.
- If cookie sessions are used, choose appropriate `HttpOnly`, `SameSite`, and `Secure` settings for the environment.

### 7.3 File handling

- Enforce file count and size on the server.
- Inspect file content/signature, not just submitted MIME type/extension.
- Generate object keys on the server; do not use user-supplied filenames as storage keys.
- Keep bucket/object access private by default.
- Authorize document access before returning a short-lived signed URL or streaming a file.
- Do not expose bucket credentials, internal object keys unnecessarily, or stack traces.

### 7.4 MongoDB/S3 consistency

The implementation must make partial failures understandable and recoverable within the chosen scope.

The architecture ownerure and backend implementation must specify what happens when:

- upload to S3 succeeds but MongoDB persistence fails;
- MongoDB metadata is created but S3 upload fails;
- removal from S3 succeeds but metadata update fails, or vice versa;
- cleanup/compensation itself fails.

A reasonable strategy may use compensating actions and an explicitly documented orphan-cleanup limitation. Another strategy is acceptable if its states and trade-offs are clear. Do not describe a best-effort compensation as atomic consistency.

## 8. UX and accessibility scope

UX owns user journeys and interface behavior; Frontend owns implementation. UX must not invent business rules or user research evidence.

At minimum, specify:

- customer request creation;
- attachment selection, validation feedback, and upload progress/limitations;
- creation confirmation and secure tracking instructions;
- public status lookup and its not-found/invalid-token states;
- administrative authentication;
- admin request list with pagination/filtering;
- request detail, document access, field editing, and status actions;
- loading, empty, success, error, and disabled states;
- responsive behavior for relevant screen sizes;
- keyboard usability, semantic structure, labels, focus states, and appropriate contrast.

Keep visual design focused and coherent. The challenge says visual appearance is not the primary evaluation factor, so do not spend disproportionate time on decorative polish.

## 9. Definition of done and acceptance criteria

### 9.1 Customer flow

- [ ] Required fields are validated on frontend and backend.
- [ ] A valid request is persisted with a unique identifier, `PENDING` status, `createdAt`, and `updatedAt`.
- [ ] Up to five allowed files can be attached, respecting the per-file size limit.
- [ ] The backend rejects invalid file types/content, oversized files, and more than five attachments.
- [ ] The customer receives a clear confirmation and the information needed to consult status.
- [ ] Status lookup requires the chosen secure mechanism and returns no unnecessary personal information.
- [ ] Invalid identifier/token combinations do not reveal whether another person's request exists beyond what is necessary for a safe response.

### 9.2 Administrative flow

- [ ] Administrative access is protected.
- [ ] Every administrative API operation checks authorization on the server.
- [ ] Request listing uses server-side pagination and supports status filtering.
- [ ] Ordering is deterministic for pagination.
- [ ] Details show required request information and controlled document access.
- [ ] Allowed customer/description fields can be edited; prohibited or immutable fields cannot be modified accidentally.
- [ ] Backend rejects all invalid status transitions, including direct API calls.
- [ ] Status updates preserve correct timestamps and handle conflicting updates appropriately for the chosen design.
- [ ] Files are not publicly accessible by default.

### 9.3 Engineering and submission

- [ ] MongoDB runs using the documented local setup.
- [ ] An S3 adapter/integration exists; local/mock mode is explicitly named and not misrepresented as a live AWS test.
- [ ] `.env.example` lists required variables without real secrets.
- [ ] Automated tests cover lifecycle rules and relevant API flows.
- [ ] Upload validation and access-control behavior have automated coverage appropriate to the chosen architecture.
- [ ] Lint, typecheck, tests, and build have been run where applicable; exact commands and observed results are documented.
- [ ] README lets an evaluator run the project using only the documented steps.
- [ ] README contains `Decisões técnicas`, `Uso de IA`, known limitations, and what would be improved with more time.
- [ ] API endpoints/contracts or a collection of example requests are documented.
- [ ] Git history is understandable. No minimum commit count is required.
- [ ] The candidate can explain the architecture, security model, state transitions, persistence, upload consistency, tests, and limitations.

## 10. Responsibilities and collaboration

All contributors should follow the shared engineering standard and the responsibilities below. Report evidence, not just conclusions.

### architecture ownerure and technical direction

- Leads repository discovery, requirement decomposition, architecture, domain boundaries, contracts, and material technical decisions.
- Decides backend placement/framework, architecture pattern, monorepo/workspace strategy, data model, and integration boundaries.
- May propose alternatives and must make a clear recommendation.
- Does not implement product features during the architecture gate.
- Does not expand product scope or override challenge constraints.

### UX / Product Design

- Defines customer/admin journeys, information hierarchy, interaction behavior, screen states, accessibility, and responsive requirements.
- Works from approved requirements and domain rules.
- Does not invent user research, product policies, status transitions, or technical contracts.
- Hands off concise, implementable specifications to Frontend and QA.

### Backend implementation

- Implements approved backend/domain behavior, HTTP endpoints, MongoDB persistence, server-side validation, authentication/authorization checks, tracking, and storage integration.
- Adds relevant automated tests and reports exact commands/results.
- Does not silently change approved contracts or business rules.
- Coordinates any contract changes with architecture ownerure and frontend implementation.

### Frontend implementation

- Implements Next.js customer/admin experiences from UX specifications and approved API contracts.
- Handles form behavior, client-side validation, loading/empty/error/success states, accessibility, responsive UI, and API integration.
- Does not treat frontend validation or route hiding as security controls.
- Does not invent backend behavior when a contract is missing.

### Quality assurance

- Independently derives risk-based test scenarios and acceptance criteria.
- Tests business rules, API behavior, validation, authorization, pagination, upload restrictions, failure modes, and critical end-to-end flows.
- Does not change production code to make tests pass or approve unexecuted tests.
- Reports defects with severity, reproducible steps, expected/observed behavior, and evidence.

### Project coordination

- Maintains the phase gates, a single source of truth, and clear handoffs.
- Delegates work with bounded scope, input artifacts, acceptance criteria, and output expectations.
- Avoids having multiple specialists edit the same files concurrently without an explicit ownership plan.
- Resolves dependencies before parallelizing work.
- Does not override specialist decisions without documenting the reason and obtaining the appropriate decision.

## 11. Execution plan and gates

### Phase 0 — Repository discovery and architecture

1. Inspect repository contents, `git status`, instructions, current stack, dependencies, tests, scripts, environment configuration, and existing changes.
2. Confirm whether the repository is empty or already contains implementation that must be preserved.
3. Extract requirements and ambiguities from the challenge.
4. Produce a concise architecture proposal and decision record.
5. Explicitly evaluate:
   - monorepo vs. separate repositories;
   - Turborepo vs. simpler workspace scripts;
   - Next.js backend code vs. separate Node.js API vs. allowed Golang option;
   - Fastify vs. NestJS or other justified framework options if a separate Node API is chosen;
   - lightweight modular/layered structure vs. Clean/Hexagonal architecture ownerure;
   - MongoDB schema, embedding/reference strategy, indexes, and data access library;
   - shared runtime contracts strategy, if any;
   - authentication/tracking design;
   - upload flow and S3/MongoDB consistency strategy;
   - test strategy and local execution approach.
6. State assumptions and pending product decisions explicitly.
7. Produce only enough architecture documentation to make implementation consistent.

**Gate 0 — architecture ownerure approval:** no implementation begins until the proposal satisfies the challenge constraints, identifies important trade-offs, defines API/domain contracts, and gives Backend, Frontend, UX, and QA enough information to proceed. The architecture owner may choose a concise decision table instead of creating many documents.

### Phase 1 — UX and QA preparation (parallel)

**UX:** define the required journeys, screens, field rules already present in the challenge, states, responsive behavior, and accessibility essentials. Keep artifacts concise.

**QA:** translate requirements into acceptance criteria and a risk-based test matrix. Identify test cases for invalid state transitions, unauthorized access, public tracking, pagination, file validation, and MongoDB/S3 partial failures.

**Gate 1 — Experience and test readiness:** UX behavior must agree with approved domain/API contracts. QA must have testable expected outcomes. Unresolved business semantics remain visible as `NEEDS_DECISION`.

### Phase 2 — Implementation (Backend and Frontend, parallel where safe)

**Backend:** implement the approved API/domain design, MongoDB persistence, state machine, server-side validation, admin authorization, secure tracking, upload adapter, S3 integration, and appropriate automated tests.

**Frontend:** implement customer and administrative journeys using Next.js + TypeScript, approved contracts, UX specifications, and accessible UI states.

If the architecture owner selects Next.js as the only application server, divide ownership by modules/files and coordinate carefully; do not create artificial separate applications merely to preserve the phase labels.

Both specialists must coordinate contract changes before merging them. A contract change requires an impact assessment and corresponding frontend/backend/QA updates.

**Gate 2 — Implementation handoff:** implementation specialists report changed files, behavior, tests, remaining gaps, and exact validation results. Do not label unexecuted checks as passed.

### Phase 3 — Independent QA and remediation

1. Run unit, integration, contract, and selected end-to-end tests appropriate to the design.
2. Verify customer creation → confirmation → status lookup.
3. Verify admin authentication → list/filter/pagination → detail → edit → valid/invalid status changes.
4. Verify uploads: allowed files, invalid content, size/count limits, controlled access, and removal/replacement behavior if implemented.
5. Verify unauthorized access to admin endpoints and documents.
6. Exercise relevant partial-failure behavior and verify that documented recovery/limitations match implementation.
7. Run lint, typecheck, tests, and builds.
8. Report `PASS`, `FAIL`, `PARTIAL`, or `BLOCKED` with reproducible evidence.

Backend/Frontend fix defects within their areas; QA re-runs impacted tests independently.

**Gate 3 — Quality:** no mandatory acceptance criterion may be reported as passed without execution or other direct evidence. Any remaining failure/blocker must be explicit in the final submission.

### Phase 4 — Submission and interview readiness

1. Complete README and `.env.example`.
2. Document local MongoDB setup and the selected S3 mode, including how real S3 is configured without exposing credentials.
3. Document API endpoints/contracts or provide a request collection.
4. Complete `Decisões técnicas` with architecture, backend placement/framework, data model, authentication/tracking, file upload, consistency, and material trade-offs.
5. Complete `Uso de IA`: tools used, tasks where they helped, and how generated code/answers were reviewed and validated.
6. List known limitations and what would be done differently with more time.
7. Verify setup from a clean environment or as close to one as feasible.
8. Prepare the candidate to explain every material decision and limitation honestly.

**Gate 4 — Submission readiness:** the repository can be run using the README; mandatory flows work; verification evidence is recorded; no secrets or real personal data are committed; limitations are transparent.

## 12. Timebox and prioritization

The challenge suggests 4–6 hours. The team must manage scope accordingly. The architecture phase should propose a time-aware plan at Gate 0.

Recommended priority order if time becomes constrained:

1. Correct request lifecycle and MongoDB persistence.
2. Server-side validation and administrative authorization.
3. Secure public status consultation.
4. File upload constraints and private/controlled access, with an honest S3 integration story.
5. Server-side pagination and status filtering.
6. Automated tests for lifecycle and critical API/security behavior.
7. Reproducible README, decisions, AI usage, and limitations.
8. Visual refinements beyond usability/accessibility essentials.

Do not sacrifice mandatory requirements silently. If a requirement cannot be completed within the timebox, mark it `PARTIAL` or `BLOCKED`, explain why, and document the smallest safe next step.

## 13. Explicit non-goals

Unless the actual challenge or a later approved decision requires them, do not implement:

- equipment inventory management;
- quotations, bookings, rental contracts, billing, invoicing, or payments;
- notifications, analytics, dashboards beyond the required request list;
- customer accounts or full identity-management infrastructure;
- multiple organizations/tenants;
- mobile native applications;
- elaborate permissions/RBAC;
- production-grade deployment infrastructure;
- features inferred from what a real equipment-rental platform might eventually need.

Do not spend time criticizing the company's stack. The implementation must respect the specified technologies. Alternative approaches may be mentioned in technical discussion only where they illuminate a concrete trade-off; do not create a second implementation.

## 14. Required handoff format

At the end of each phase, the lead specialist reports:

- status: `COMPLETED`, `PARTIALLY_COMPLETED`, `BLOCKED`, or `NEEDS_DECISION`;
- phase/gate evaluated;
- requirements addressed;
- facts discovered and assumptions made;
- decisions and trade-offs;
- artifacts/files created or changed;
- tests/commands executed and observed outcomes;
- risks, blockers, and precise next actions.

For the final handoff, include an acceptance matrix with each mandatory criterion marked `PASS`, `FAIL`, `PARTIAL`, `BLOCKED`, or justified `N/A`, with evidence. The QA gate must remain independent from implementation status.

## 15. Initial execution instruction

> Read `CLAUDE.md`, `docs/PROJECT_SCOPE.md`, `docs/EXECUTION_BRIEF.md`, `.claude/ENGINEERING_BAR.md`, and all applicable repository instructions. Start with Phase 0 only and complete architecture discovery and design first. Do not implement before Gate 0.
>
> The architecture owner is responsible for the technical recommendation. Do not preselect Fastify, NestJS, a separate API, Next.js Route Handlers, Clean architecture ownerure, or a specific monorepo structure. Explicitly evaluate the proposed Turborepo monorepo and the relevant backend/architecture alternatives, then recommend the simplest defensible option within the challenge constraints and timebox.
>
> Preserve all mandatory challenge requirements: Next.js + TypeScript frontend, Node.js or Golang backend, MongoDB, S3 implementation or demonstrable integration, REST API, server-side validation, server-side pagination, required status transitions, file restrictions, automated tests, and reproducible local setup. Do not create a second implementation to demonstrate an alternative stack.
>
> After Gate 0, prepare UX and QA criteria, then implement backend and frontend work, followed by independent QA and submission documentation. Require evidence for every claimed result. Avoid overengineering, preserve existing work, surface unresolved decisions, and do not claim production readiness. The goal is a correct, explainable technical-challenge submission, not a production platform.

---

## Challenge reference

This brief is based on `Teste_Tecnico_Escoramento.pdf`, especially:

- Sections 1–3: objective, context, scope, and API;
- Section 4: business rules and attachment constraints;
- Section 5: technical requirements;
- Sections 6–7: deliverables, timebox, and restrictions;
- Sections 8–9: evaluation criteria and final checklist.

When in doubt, consult the original challenge PDF rather than treating this brief as a replacement for it.
