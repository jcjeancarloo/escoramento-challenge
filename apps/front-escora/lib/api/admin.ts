import { http, BASE_URL, HttpError } from './http'
import {
  type RequestListResponse,
  type RequestResponse,
  type UpdateRequestInput,
  type StatusChangeInput,
  type UploadAttachmentResponse,
} from '@escoramento/contracts'

const ADMIN_BASE = '/api/admin'

// ---------------------------------------------------------------------------
// Requests (no auth required - simulated session on frontend only)
// ---------------------------------------------------------------------------

export async function getStats() {
  return http<{
    total: number
    PENDING: number
    UNDER_REVIEW: number
    APPROVED: number
    CANCELLED: number
  }>(`${ADMIN_BASE}/requests/stats`, {
    method: 'GET',
  })
}

export interface ListRequestsInput {
  page?: number
  limit?: number
  status?: string
}

export async function listRequests(
  params: ListRequestsInput,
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
    { method: 'GET' },
  )
}

export async function getRequest(id: string) {
  return http<RequestResponse>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}`,
    { method: 'GET' },
  )
}

export async function updateRequest(
  id: string,
  data: UpdateRequestInput,
) {
  return http<RequestResponse>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    },
  )
}

export async function changeStatus(
  id: string,
  status: string,
) {
  return http<{ status: string }>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    },
  )
}

export async function uploadAttachment(
  id: string,
  file: File,
): Promise<UploadAttachmentResponse> {
  const form = new FormData()
  form.append('file', file)
  return http<UploadAttachmentResponse>(
    `${ADMIN_BASE}/requests/${encodeURIComponent(id)}/attachments`,
    {
      method: 'POST',
      body: form,
    },
  )
}

export async function deleteAttachment(
  id: string,
  fileId: string,
): Promise<void> {
  const res = await fetch(
    `${BASE_URL}${ADMIN_BASE}/requests/${encodeURIComponent(id)}/attachments/${encodeURIComponent(fileId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const body = await res.text().catch(() => undefined)
    throw new HttpError(`HTTP ${res.status} ${res.statusText}`, res.status, body)
  }
}

export async function downloadAttachment(
  id: string,
  fileId: string,
): Promise<Blob> {
  const res = await fetch(
    `${BASE_URL}${ADMIN_BASE}/requests/${encodeURIComponent(id)}/attachments/${encodeURIComponent(fileId)}`,
    { method: 'GET' },
  )
  if (!res.ok) {
    const body = await res.text().catch(() => undefined)
    throw new HttpError(`HTTP ${res.status} ${res.statusText}`, res.status, body)
  }
  return res.blob()
}
