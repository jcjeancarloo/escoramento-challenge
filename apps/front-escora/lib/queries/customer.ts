'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { http } from '@/lib/api/http'
import {
  CreateRequestResponseSchema,
  type CreateRequestResponse,
  TrackResponseSchema,
  type TrackResponse,
  type CreateRequestInput,
} from '@escoramento/contracts'

export const customerKeys = {
  request: () => ['customer', 'request'] as const,
  track: (protocol: string, token: string) => ['customer', 'track', protocol, token] as const,
}

export interface CreateRequestVariables {
  data: CreateRequestInput
  files: File[]
}

export function useCreateRequest() {
  return useMutation({
    mutationFn: async (variables: CreateRequestVariables): Promise<CreateRequestResponse> => {
      const formData = new FormData()
      formData.append('name', variables.data.name)
      formData.append('email', variables.data.email)
      formData.append('phone', variables.data.phone)
      formData.append('description', variables.data.description)
      variables.files.forEach((file) => {
        formData.append('files', file)
      })
      const response = await http.postForm<CreateRequestResponse>('/api/public/requests', formData)
      return CreateRequestResponseSchema.parse(response)
    },
  })
}

export interface TrackRequestQuery {
  protocol: string | null
  token: string | null
}

export function useTrackRequest({ protocol, token }: TrackRequestQuery) {
  return useQuery({
    queryKey: customerKeys.track(protocol ?? '', token ?? ''),
    queryFn: async ({ signal }) => {
      const response = await http.get<TrackResponse>(
        `/api/public/requests/${encodeURIComponent(protocol!)}/track?token=${encodeURIComponent(token!)}`,
        { signal },
      )
      return TrackResponseSchema.parse(response)
    },
    enabled: !!protocol && !!token,
    staleTime: 5000,
    retry: 1,
  })
}
