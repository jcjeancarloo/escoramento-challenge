'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  type CreateRequestInput,
  type CreateRequestResponse,
  type RequestResponse,
  type RequestListItem,
  type RequestStatus,
  type Attachment,
  type StatusTransition,
} from '@escoramento/contracts'

export interface RequestAttachment {
  name: string
  size: number
  type: string
}

export interface StatusEvent {
  status: RequestStatus
  note: string
  at: string
}

export interface Request extends RequestResponse {
  token: string
  consultationToken: string
  message: string
  history: StatusEvent[]
}

interface StoreState {
  requests: Request[]
  lastCreatedId: string | null
  isAdminAuthenticated: boolean
  theme: 'dark' | 'light'

  createRequest: (input: CreateRequestInput & { attachments: RequestAttachment[] }) => Request
  verifyRequest: (id: string, token: string) => Request | undefined
  getRequest: (id: string) => Request | undefined
  updateRequest: (id: string, changes: Partial<Pick<Request, 'description'>>) => void
  transitionRequest: (id: string, status: RequestStatus) => boolean
  signIn: (email: string, password: string) => boolean
  signOut: () => void
  toggleTheme: () => void
}

const VALID_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  PENDING: ['UNDER_REVIEW', 'CANCELLED'],
  UNDER_REVIEW: ['APPROVED', 'CANCELLED'],
  APPROVED: [],
  CANCELLED: [],
}

const DEMO_ADMIN_EMAIL = 'admin@escora.demo'
const DEMO_ADMIN_PASSWORD = 'escora123'

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      requests: [],
      lastCreatedId: null,
      isAdminAuthenticated: false,
      theme: 'dark',

      createRequest: (input) => {
        const now = new Date().toISOString()
        const id = `ESC-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
        const token = crypto.randomUUID().replaceAll('-', '')

        const attachments: Attachment[] = input.attachments.map((att) => ({
          fileId: crypto.randomUUID(),
          originalName: att.name,
          mimeType: att.type as 'application/pdf' | 'image/png' | 'image/jpeg',
          size: att.size,
          uploadedAt: now,
        }))

        const request: Request = {
          requestId: id,
          protocol: id,
          consultationToken: token,
          status: 'PENDING',
          createdAt: now,
          message: 'Solicitação recebida com sucesso',
          customer: {
            name: input.name,
            email: input.email,
            phone: input.phone,
          },
          description: input.description,
          attachments,
          updatedAt: now,
          statusHistory: [
            {
              from: 'PENDING',
              to: 'PENDING',
              at: now,
              by: 'customer',
            },
          ],
          token,
          history: [{ status: 'PENDING', note: 'Solicitação recebida', at: now }],
        }

        set((state) => ({
          requests: [request, ...state.requests],
          lastCreatedId: id,
        }))

        return request
      },

      verifyRequest: (id, token) => {
        const request = get().requests.find(
          (item) => item.requestId.toLowerCase() === id.trim().toLowerCase()
        )
        return request && request.consultationToken === token.trim() ? request : undefined
      },

      getRequest: (id) => {
        return get().requests.find((request) => request.requestId === id)
      },

      updateRequest: (id, changes) => {
        const updatedAt = new Date().toISOString()
        set((state) => ({
          requests: state.requests.map((request) =>
            request.requestId === id
              ? { ...request, ...changes, updatedAt }
              : request
          ),
        }))
      },

      transitionRequest: (id, status) => {
        const request = get().requests.find((item) => item.requestId === id)
        if (!request) return false

        if (!VALID_TRANSITIONS[request.status].includes(status)) return false

        const updatedAt = new Date().toISOString()
        const note =
          status === 'UNDER_REVIEW'
            ? 'Análise iniciada'
            : status === 'APPROVED'
              ? 'Solicitação aprovada'
              : 'Solicitação cancelada'

        set((state) => ({
          requests: state.requests.map((item) =>
            item.requestId === id
              ? {
                  ...item,
                  status,
                  updatedAt,
                  statusHistory: [
                    ...item.statusHistory,
                    {
                      from: item.status,
                      to: status,
                      at: updatedAt,
                      by: 'admin',
                    },
                  ],
                  history: [...item.history, { status, note, at: updatedAt }],
                }
              : item
          ),
        }))

        return true
      },

      signIn: (email, password) => {
        const valid =
          email.trim().toLowerCase() === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASSWORD
        set({ isAdminAuthenticated: valid })
        return valid
      },

      signOut: () => set({ isAdminAuthenticated: false }),

      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
    }),
    {
      name: 'escoramento-store',
      partialize: (state) => ({
        theme: state.theme,
      }),
    }
  )
)