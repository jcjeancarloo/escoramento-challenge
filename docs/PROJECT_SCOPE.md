# Project Scope — Full Stack Technical Challenge

## Purpose

Build a full-stack module for an equipment-rental company. Customers submit requests and documents; internal operators review, update, and track requests.

This document structures the requirements in the supplied challenge. If wording here conflicts with the original PDF, the PDF prevails. Do not add requirements that the challenge does not state.

## Mandatory technology constraints

- Frontend: Next.js with TypeScript.
- Backend: Node.js; it may be in the same repository or separate.
- Database: MongoDB.
- File storage: AWS S3. A testable abstraction/local mock is allowed, provided an S3 implementation or demonstrable integration exists.
- HTTP/REST API with coherent contracts and status codes.
- Environment-based configuration; no secrets committed.

The challenge does not mandate a backend framework, monorepo, workspace tool, ORM/ODM, or architecture pattern. Those are design decisions to justify.

## Customer area

- Create a request with name, email, phone, and description.
- Attach up to five files per request.
- Show creation confirmation and an identifier for status consultation.
- Provide secure status consultation using a mechanism selected and documented by the candidate.

## Administrative area

- Protected access using authentication or a clearly documented simulated mechanism.
- Server-paginated request list with status filter.
- View request details, customer data, and documents.
- Edit registration data/description and change status subject to business rules.

## API and persistence

Provide endpoints/resources for creation, consultation, listing, editing, status changes, and document management. Validate on the server. Persist requests and file metadata in MongoDB.

## Business rules

- Every request has a unique identifier and starts as `PENDING`.
- Allowed statuses: `PENDING`, `UNDER_REVIEW`, `APPROVED`, `CANCELLED`.
- Allowed transitions: `PENDING -> UNDER_REVIEW`, `PENDING -> CANCELLED`, `UNDER_REVIEW -> APPROVED`, `UNDER_REVIEW -> CANCELLED`.
- `APPROVED` and `CANCELLED` are terminal states for this challenge.
- The backend enforces transitions regardless of client.
- Maximum five files per request; suggested maximum 10 MB each; accepted formats PDF, PNG, JPEG.
- Do not trust filename or browser-supplied Content-Type alone.
- Explain consistency strategy for MongoDB and S3 on removal/replacement; distributed transaction is not required.
- Pagination is server-side.
- Persist consistent dates including `createdAt` and `updatedAt`.

## Delivery requirements

- GitHub repository and commit history.
- README with prerequisites, setup, environment example, run and test commands.
- Instructions for MongoDB and S3, or a clearly identified local/mock alternative.
- Endpoint documentation or example request collection.
- README section `Decisões técnicas` covering architecture, upload, authorization, data consistency, and trade-offs.
- README section `Uso de IA` describing tools used, where they helped, and how output/code was validated.
- Known limitations and what could be improved with more time.
- Deploy is optional; local execution must be reproducible from README.

## Explicitly out of scope unless clarified

Do not assume requirements for equipment inventory, rental contracts, payments, billing, reservation workflows, notifications, or other ERP capabilities. Raise any proposed expansion as a decision, not an implementation task.

## Evaluation emphasis

Understanding, reasoning, correctness, security, persistence, tests, communication, and ability to explain/evolve the solution. Visual polish and feature count are not primary evaluation factors.

## Timebox

The challenge suggests 4–6 hours and does not expect a production-ready product. Prioritize essential flows and document incomplete work honestly.
