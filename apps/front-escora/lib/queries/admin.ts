import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { useAdminSession } from '@/components/providers/admin-session-provider'
import {
  getStats,
  listRequests,
  getRequest,
  updateRequest,
  changeStatus,
  uploadAttachment,
  deleteAttachment,
  downloadAttachment,
} from '@/lib/api/admin'
import type { RequestListItem, RequestListResponse, RequestResponse } from '@escoramento/contracts'

export type { RequestListItem, RequestListResponse, RequestResponse }

// ---------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------

export const adminKeys = {
  stats: ['admin', 'stats'] as const,
  requests: (page: number, limit: number, status?: string) =>
    ['admin', 'requests', page, limit, status ?? 'ALL'] as const,
  request: (id: string) => ['admin', 'request', id] as const,
}

// ---------------------------------------------------------------------------
// useAdminStats
// ---------------------------------------------------------------------------

export function useAdminStats(
  options?: Omit<
    UseQueryOptions<
      Awaited<ReturnType<typeof getStats>>,
      Error,
      Awaited<ReturnType<typeof getStats>>,
      typeof adminKeys.stats
    >,
    'queryKey' | 'queryFn' | 'enabled'
  >,
) {
  return useQuery({
    queryKey: adminKeys.stats,
    queryFn: () => getStats(),
    enabled: true,
    ...options,
  })
}

// ---------------------------------------------------------------------------
// useAdminRequests
// ---------------------------------------------------------------------------

export function useAdminRequests(
  params: { page?: number; limit?: number; status?: string },
  options?: Omit<
    UseQueryOptions<
      RequestListResponse,
      Error,
      RequestListResponse,
      ReturnType<typeof adminKeys.requests>
    >,
    'queryKey' | 'queryFn' | 'enabled'
  >,
) {
  const page = params.page ?? 1
  const limit = params.limit ?? 20
  const status = params.status ?? 'ALL'

  return useQuery({
    queryKey: adminKeys.requests(page, limit, status),
    queryFn: () => listRequests({ page, limit, status }),
    enabled: true,
    ...options,
  })
}

// ---------------------------------------------------------------------------
// useAdminRequest
// ---------------------------------------------------------------------------

export function useAdminRequest(
  id: string,
  options?: Omit<
    UseQueryOptions<
      RequestResponse,
      Error,
      RequestResponse,
      ReturnType<typeof adminKeys.request>
    >,
    'queryKey' | 'queryFn' | 'enabled'
  >,
) {
  return useQuery({
    queryKey: adminKeys.request(id),
    queryFn: () => getRequest(id),
    enabled: !!id,
    ...options,
  })
}

// ---------------------------------------------------------------------------
// useUpdateRequest
// ---------------------------------------------------------------------------

export function useUpdateRequest(
  options?: Omit<
    UseMutationOptions<
      RequestResponse,
      Error,
      { id: string; data: Parameters<typeof updateRequest>[1] },
      unknown
    >,
    'mutationFn'
  >,
) {
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, data }) => updateRequest(id, data),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: adminKeys.requests(1, 20, 'ALL') })
      client.invalidateQueries({ queryKey: adminKeys.request(variables.id) })
      ;(options?.onSuccess as any)?.(_data, variables)
    },
  })
}

// ---------------------------------------------------------------------------
// useChangeStatus
// ---------------------------------------------------------------------------

export function useChangeStatus(
  options?: Omit<
    UseMutationOptions<
      { status: string },
      Error,
      { id: string; status: string },
      unknown
    >,
    'mutationFn'
  >,
) {
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, status }) => changeStatus(id, status),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: adminKeys.requests(1, 20, 'ALL') })
      client.invalidateQueries({ queryKey: adminKeys.request(variables.id) })
      ;(options?.onSuccess as any)?.(_data, variables)
    },
  })
}

// ---------------------------------------------------------------------------
// useUploadAttachment
// ---------------------------------------------------------------------------

export function useUploadAttachment(
  options?: Omit<
    UseMutationOptions<
      Awaited<ReturnType<typeof uploadAttachment>>,
      Error,
      { id: string; file: File },
      unknown
    >,
    'mutationFn'
  >,
) {
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, file }) => uploadAttachment(id, file),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: adminKeys.request(variables.id) })
      ;(options?.onSuccess as any)?.(_data, variables)
    },
  })
}

// ---------------------------------------------------------------------------
// useDownloadAttachment
// ---------------------------------------------------------------------------

export function useDownloadAttachment(
  options?: Omit<
    UseMutationOptions<
      Blob,
      Error,
      { id: string; fileId: string },
      unknown
    >,
    'mutationFn'
  >,
) {
  return useMutation({
    mutationFn: ({ id, fileId }) => downloadAttachment(id, fileId),
    ...options,
  })
}

// ---------------------------------------------------------------------------
// useDeleteAttachment
// ---------------------------------------------------------------------------

export function useDeleteAttachment(
  options?: Omit<
    UseMutationOptions<
      void,
      Error,
      { id: string; fileId: string },
      unknown
    >,
    'mutationFn'
  >,
) {
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, fileId }) => deleteAttachment(id, fileId),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: adminKeys.request(variables.id) })
      ;(options?.onSuccess as any)?.(_data, variables)
    },
  })
}

// ---------------------------------------------------------------------------
// useAdminLogout
// ---------------------------------------------------------------------------

export function useAdminLogout(
  options?: Omit<UseMutationOptions<void, Error, void, unknown>, 'mutationFn'>,
) {
  const { logout } = useAdminSession()
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: async () => {
      logout()
    },
    onSuccess: () => {
      client.clear()
      ;(options?.onSuccess as any)?.()
    },
  })
}
