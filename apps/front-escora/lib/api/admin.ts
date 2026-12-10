import { http } from './http'
import {
  type AdminLoginInput,
  type TokenResponse,
  type RequestListResponse,
  type RequestResponse,
  type UpdateRequestInput,
  type StatusChangeInput,
  type UploadAttachmentResponse,
  type SignedUrlResponse,
} from '@escoramento/contracts'

const ADMIN_BASE = '/api/admin'

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function adminLogin(
  input: AdminLoginInput,
): Promise<TokenResponse> {
  return http<TokenResponse>(`${ADMIN_BASE}/auth/login`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function adminLogout(): Promise<void> {
  await http(`${ADMIN_BASE}/auth/logout`, { method: 'POST' })
}

// ---------------------------------------------------------------------------
// Requests (all require Authorization: Bearer <accessToken>)
// ---------------------------------------------------------------------------

export async function getStats(token: string) {
  return http<{
    total: number
    PENDING: number
    UNDER_REVIEW: number
    APPROVED: number
    CANCELLED: number
  }>(`${ADMIN_BASE}/requests/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export interface ListRequestsInput {
  page?: number
  limit?: number
  status?: string
}

export async function listRequests(
  params: ListRequestsInput,
  token: string,
): Promise<RequestListResponse> {
  const search = new URLSearchParams()
  if (params.page != null) search.set('page', String(params.page))
  if (params.limit != null) search.set('limit', String(params.limit))
  if (params.status != null && params.status !== 'ALL') {
    search.set('status', params.status)
  }
  const qs = search.toString() ? `?${search.toString()}` : ''
  return http<RequestListResponse>(
    `${ADMIN_BASE}/requests${qs}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
}

export async function getRequest(id: string, token: string) {
  return http<RequestResponse>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
}

export async function updateRequest(
  id: string,
  data: UpdateRequestInput,
  token: string,
) {
  return http<RequestResponse>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    },
  )
}

export async function changeStatus(
  id: string,
  status: string,
  token: string,
) {
  return http<{ status: string }>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    },
  )
}

export async function uploadAttachment(
  id: string,
  file: File,
  token: string,
): Promise<UploadAttachmentResponse> {
  const form = new FormData()
  form.append('file', file)
  return http<UploadAttachmentResponse>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}/attachments`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    },
  )
}

export async function deleteAttachment(
  id: string,
  fileId: string,
  token: string,
): Promise<void> {
  await http(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}/attachments/${encodeURIComponent(fileId)}`,
    { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
  )
}

export async function getAttachmentUrl(
  id: string,
  fileId: string,
  token: string,
): Promise<SignedUrlResponse> {
  return http<SignedUrlResponse>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}/attachments/${encodeURIComponent(fileId)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
}
