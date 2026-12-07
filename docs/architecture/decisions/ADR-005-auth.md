# ADR-005: Authentication & Authorization

- **Status:** Proposed
- **Date:** 2026-12-07

## Context
Two distinct access patterns:
1. **Public tracking:** Customer receives `requestId` + `consultationToken` at creation; uses both to lookup status
2. **Admin area:** Protected, requires authentication

## Public Tracking (Customer)
- On request creation: generate cryptographically random `consultationToken` (32 bytes, base64url)
- Store only `consultationTokenHash = await bcrypt.hash(token, 12)` in MongoDB
- Return raw token **once** in creation response (with clear warning: "save this, cannot be recovered")
- Lookup endpoint: `GET /api/public/requests/:requestId/track?token=:token`
- Verify: `await bcrypt.compare(token, doc.consultationTokenHash)`
- Response: only `requestId`, `status`, `createdAt`, `updatedAt` — **no PII, no attachments**

## Admin Authentication
**Option: Simulated JWT with HS256 (documented as challenge simplification)**
- Single admin user configured via env: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` (bcrypt)
- Login: `POST /api/admin/auth/login` → returns HttpOnly, Secure, SameSite=Strict cookie with JWT
- JWT payload: `{ sub: 'admin', email: string, iat, exp }` (15min access, 7d refresh rotation)
- Middleware validates JWT on all `/api/admin/*` routes
- **Documented as simulated:** No registration, no password reset, no RBAC — sufficient for challenge scope
- Alternative considered: HTTP Basic Auth (simpler but less realistic), NextAuth (overhead)

## Why Not Real Auth System
- Challenge: "simulated mechanism explicitly documented as challenge simplification"
- Timebox: 4-6 hours — building real auth (registration, reset, email verification) is out of scope
- Security bar: JWT with HttpOnly cookies + bcrypt meets "protected access" requirement

## Validation
- Public tracking: token never logged, only hash stored, bcrypt comparison
- Admin: JWT validated on every request, HttpOnly cookie prevents XSS
- Failed auth returns 401 with generic message (no user enumeration)