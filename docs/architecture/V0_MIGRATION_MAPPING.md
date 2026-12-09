# V0 Frontend Migration - Contract Mapping

## Overview
This document maps the v0 frontend screens/components to the existing backend endpoints and contracts.

## Mapping Table

| Funcionalidade | Origem v0 (DemoStore) | Endpoint Real | Contrato Existente |
|---|---|---|---|
| Criar solicitação | `createRequest(input: NewRequest)` | `POST /api/public/requests` | `CreateRequestInput` → `CreateRequestResponse` |
| Enviar anexos | Apenas metadados em `attachments` | `POST /api/admin/requests/{id}/attachments` | `UploadAttachmentResponse` |
| Consultar solicitação (cliente) | `verifyRequest(id, token)` | `GET /api/public/requests/{id}/track?token=` | `TrackQuery` → `TrackResponse` / `RequestResponse` |
| Login administrativo | `signIn(email, password)` | `POST /api/admin/auth/login` | `AdminLoginInput` → `TokenResponse` |
| Logout administrativo | `signOut()` | `POST /api/admin/auth/logout` | - |
| Visão geral (dashboard) | `requests` array + filtros locais | `GET /api/admin/requests/stats` | `RequestStats` |
| Listar solicitações | `requests` array + paginação/filtros locais | `GET /api/admin/requests?page=&limit=&status=` | `RequestListResponse` (paginado) |
| Consultar detalhes | `getRequest(id)` | `GET /api/admin/requests/{id}` | `RequestResponse` |
| Editar solicitação | `updateRequest(id, changes)` | `PATCH /api/admin/requests/{id}` | `UpdateRequestInput` → `RequestResponse` |
| Alterar status | `transitionRequest(id, status)` | `PATCH /api/admin/requests/{id}/status` | `StatusChangeInput` → `RequestResponse` |
| Consultar documentos | `request.attachments` | `GET /api/admin/requests/{id}/attachments/{fileId}` | `SignedUrlResponse` |
| Download documento | N/A (metadados apenas) | `GET /api/public/requests/{id}/attachments/{fileId}/download?token=` | Signed URL |
| Tema (dark/light) | `theme`, `toggleTheme()` | LocalStorage only | ThemeProvider |

## Key Differences: v0 DemoStore vs Real API

### v0 DemoStore Types
```typescript
// v0 generates its own IDs
id: `ESC-${year}-${uuid.slice(0,8).toUpperCase()}`
token: crypto.randomUUID().replaceAll('-', '')

// Status transitions enforced in frontend
PENDING → UNDER_REVIEW, CANCELLED
UNDER_REVIEW → APPROVED, CANCELLED
APPROVED → [] (final)
CANCELLED → [] (final)
```

### Real API Contracts
```typescript
// Backend generates UUIDs
requestId: string (uuid)
consultationToken: string

// Status transitions validated by backend
// Same transitions but backend is source of truth
```

### File Upload
- v0: Stores only metadata (name, size, type) in React state
- Real: Uploads to S3/MinIO, returns `fileId`, `originalName`, `mimeType`, `size`, `uploadedAt`
- Max 5 files per request, 10MB each, PDF/PNG/JPEG only
- Backend validates magic bytes

### Authentication
- v0: Hardcoded `admin@escora.demo` / `escora123`, stored in React state
- Real: JWT in HttpOnly cookie + localStorage `accessToken` for API calls
- Middleware protects `/admin/*` routes

### Pagination & Filtering
- v0: Client-side filtering, sorting, pagination on full array
- Real: Server-side pagination (`page`, `limit`), optional `status` filter

## Migration Strategy

### Phase 1: Foundation
1. Adapt v0 globals.css to current project (Tailwind v4 @theme)
2. Create new layout components based on v0 app-shells (CustomerShell, AdminShell)
3. Migrate ThemeProvider to support v0 color scheme
4. Remove DemoStoreProvider, replace with real API hooks

### Phase 2: Customer Pages
1. `/` - Home page with v0 visual design
2. `/customer/new` - Form with real API integration
3. `/customer/confirmation` - Show real `requestId` and `consultationToken`
4. `/customer/track` - Real tracking with `requestId` + `token`

### Phase 3: Admin Pages
1. `/admin/login` - Real authentication
2. `/admin/overview` - Dashboard with real stats
3. `/admin/requests` - List with server-side pagination/filtering
4. `/admin/requests/[id]` - Detail with edit, status change, attachments

### Phase 4: Cleanup & Testing
1. Remove all mock/simulation code
2. Run typecheck, lint, build
3. Execute E2E tests against real backend

## Incompatibilities to Resolve

1. **ID Format**: v0 uses `ESC-2026-XXXXXXXX`, backend uses UUID
   - Solution: Display backend UUID, accept both formats in tracking

2. **Token Format**: v0 uses 32-char hex, backend uses consultationToken
   - Solution: Use backend token format everywhere

3. **Color Scheme**: v0 uses `#10ac84` (teal), current uses `#67CD7D` (green)
   - Solution: Adopt v0 color scheme as primary identity

4. **Theme Default**: v0 defaults to dark, current defaults to light
   - Solution: Default to dark (v0 behavior), persist in localStorage

5. **Auth Storage**: v0 uses React context, real uses cookie + localStorage
   - Solution: Use api.ts `setAccessToken`/`getAccessToken` helpers

6. **Pagination**: v0 client-side, real server-side
   - Solution: Use API pagination, remove client-side pagination logic

7. **File Upload**: v0 metadata only, real S3/MinIO
   - Solution: Integrate FileUpload component with `api.uploadAttachment`