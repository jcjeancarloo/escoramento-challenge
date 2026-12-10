'use client'

import { useMutation } from '@tanstack/react-query'
import { http } from '@/lib/api/http'
import {
  CreateRequestResponseSchema,
  type CreateRequestResponse,
  TrackResponseSchema,
  type TrackResponse,
  type CreateRequestInput,
} from '@escoramento/contracts'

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

export function useTrackRequest() {
  return useMutation({
    mutationFn: async (variables: { protocol: string; token: string }): Promise<TrackResponse> => {
      const response = await http.get<TrackResponse>(
        `/api/public/requests/${encodeURIComponent(variables.protocol)}/track?token=${encodeURIComponent(variables.token)}`,
      )
      // A API confirma o rastreamento sem repetir o protocolo (o cliente já o possui).
      // Normaliza a resposta para satisfazer o contrato TrackResponse.
      return TrackResponseSchema.parse({ ...response, protocol: variables.protocol })
    },
  })
}
