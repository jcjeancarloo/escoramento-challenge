import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { useAdminSession } from '@/components/providers/admin-session-provider'
import {
  adminLogin,
  adminLogout,
  getStats,
  listRequests,
  getRequest,
  updateRequest,
  changeStatus,
  uploadAttachment,
  deleteAttachment,
  getAttachmentUrl,
} from '@/lib/api/admin'
import type { RequestListItem, RequestListResponse, RequestResponse } from '@escoramento/contracts'

export type { RequestListItem, RequestListResponse, RequestResponse }

// ---------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------

export const adminKeys = {
  login: ['admin', 'auth'] as const,
  stats: ['admin', 'stats'] as const,
  requests: (page: number, limit: number, status?: string) =>
    ['admin', 'requests', page, limit, status ?? 'ALL'] as const,
  request: (id: string) => ['admin', 'request', id] as const,
}

// ---------------------------------------------------------------------------
// useAdminLogin
// ---------------------------------------------------------------------------

export function useAdminLogin(
  options?: Omit<
    UseMutationOptions<
      Awaited<ReturnType<typeof adminLogin>>,
      Error,
      Parameters<typeof adminLogin>[0],
      unknown
    >,
    'mutationFn'
  >,
) {
  const { setToken } = useAdminSession()

  return useMutation({
    ...options,
    mutationFn: adminLogin,
    onSuccess: (data) => {
      setToken(data.accessToken)
      ;(options?.onSuccess as any)?.(data)
    },
  })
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
  const { token } = useAdminSession()

  return useQuery({
    queryKey: adminKeys.stats,
    queryFn: () => getStats(token!),
    enabled: !!token,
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
  const { token } = useAdminSession()
  const page = params.page ?? 1
  const limit = params.limit ?? 20
  const status = params.status ?? 'ALL'

  return useQuery({
    queryKey: adminKeys.requests(page, limit, status),
    queryFn: () => listRequests({ page, limit, status }, token!),
    enabled: !!token,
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
  const { token } = useAdminSession()

  return useQuery({
    queryKey: adminKeys.request(id),
    queryFn: () => getRequest(id, token!),
    enabled: !!id && !!token,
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
  const { token } = useAdminSession()
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, data }) => updateRequest(id, data, token!),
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
  const { token } = useAdminSession()
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, status }) => changeStatus(id, status, token!),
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
  const { token } = useAdminSession()
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, file }) => uploadAttachment(id, file, token!),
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
      string,
      Error,
      { id: string; fileId: string },
      unknown
    >,
    'mutationFn'
  >,
) {
  const { token } = useAdminSession()

  return useMutation({
    mutationFn: ({ id, fileId }) =>
      getAttachmentUrl(id, fileId, token!).then((res) => res.url),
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
  const { token } = useAdminSession()
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: ({ id, fileId }) => deleteAttachment(id, fileId, token!),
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
  const { setToken } = useAdminSession()
  const client = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: adminLogout,
    onSuccess: () => {
      setToken(null)
      client.clear()
      ;(options?.onSuccess as any)?.()
    },
  })
}
