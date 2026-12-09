'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

export type RequestStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'CANCELLED'
export type RequestAttachment = { name: string; size: number; type: string }
export type StatusEvent = { status: RequestStatus; note: string; at: string }
export type DemoRequest = {
  id: string
  token: string
  name: string
  email: string
  phone: string
  description: string
  attachments: RequestAttachment[]
  status: RequestStatus
  createdAt: string
  updatedAt: string
  history: StatusEvent[]
}
type NewRequest = Omit<DemoRequest, 'id' | 'token' | 'status' | 'createdAt' | 'updatedAt' | 'history'>
type EditableFields = Pick<DemoRequest, 'name' | 'email' | 'phone' | 'description'>
type Theme = 'dark' | 'light'
type DemoStore = {
  requests: DemoRequest[]
  lastCreatedId: string | null
  isAdminAuthenticated: boolean
  theme: Theme
  createRequest: (input: NewRequest) => DemoRequest
  verifyRequest: (id: string, token: string) => DemoRequest | undefined
  getRequest: (id: string) => DemoRequest | undefined
  updateRequest: (id: string, changes: EditableFields) => void
  transitionRequest: (id: string, status: RequestStatus) => boolean
  signIn: (email: string, password: string) => boolean
  signOut: () => void
  toggleTheme: () => void
}

const DemoStoreContext = createContext<DemoStore | null>(null)

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<DemoRequest[]>([])
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false)
  const [theme, setTheme] = useState<Theme>('dark')

  function createRequest(input: NewRequest) {
    const now = new Date().toISOString()
    const id = `ESC-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    const request: DemoRequest = {
      ...input,
      id,
      token: crypto.randomUUID().replaceAll('-', ''),
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      history: [{ status: 'PENDING', note: 'Solicitação recebida', at: now }],
    }
    setRequests((current) => [request, ...current])
    setLastCreatedId(id)
    return request
  }

  function verifyRequest(id: string, token: string) {
    const request = requests.find((item) => item.id.toLowerCase() === id.trim().toLowerCase())
    return request && request.token === token.trim() ? request : undefined
  }

  function getRequest(id: string) {
    return requests.find((request) => request.id === id)
  }

  function updateRequest(id: string, changes: EditableFields) {
    const updatedAt = new Date().toISOString()
    setRequests((current) => current.map((request) => request.id === id ? { ...request, ...changes, updatedAt } : request))
  }

  function transitionRequest(id: string, status: RequestStatus) {
    const request = requests.find((item) => item.id === id)
    if (!request) return false
    const allowed: Record<RequestStatus, RequestStatus[]> = {
      PENDING: ['UNDER_REVIEW', 'CANCELLED'],
      UNDER_REVIEW: ['APPROVED', 'CANCELLED'],
      APPROVED: [],
      CANCELLED: [],
    }
    if (!allowed[request.status].includes(status)) return false
    const updatedAt = new Date().toISOString()
    const note = status === 'UNDER_REVIEW' ? 'Análise iniciada' : status === 'APPROVED' ? 'Solicitação aprovada' : 'Solicitação cancelada'
    setRequests((current) => current.map((item) => item.id === id ? {
      ...item,
      status,
      updatedAt,
      history: [...item.history, { status, note, at: updatedAt }],
    } : item))
    return true
  }

  function signIn(email: string, password: string) {
    const valid = email.trim().toLowerCase() === 'admin@escora.demo' && password === 'escora123'
    setIsAdminAuthenticated(valid)
    return valid
  }

  return (
    <DemoStoreContext.Provider value={{
      requests,
      lastCreatedId,
      isAdminAuthenticated,
      theme,
      createRequest,
      verifyRequest,
      getRequest,
      updateRequest,
      transitionRequest,
      signIn,
      signOut: () => setIsAdminAuthenticated(false),
      toggleTheme: () => setTheme((current) => current === 'dark' ? 'light' : 'dark'),
    }}>
      {children}
    </DemoStoreContext.Provider>
  )
}

export function useDemoStore() {
  const store = useContext(DemoStoreContext)
  if (!store) throw new Error('useDemoStore precisa estar dentro de DemoStoreProvider.')
  return store
}
