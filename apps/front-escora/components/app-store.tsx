'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type RequestStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'CANCELLED'
export type RequestAttachment = { name: string; size: number; type: string }
export type StatusEvent = { status: RequestStatus; note: string; at: string }
export type AppRequest = {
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
type NewRequest = Omit<AppRequest, 'id' | 'token' | 'status' | 'createdAt' | 'updatedAt' | 'history'>
type EditableFields = Pick<AppRequest, 'name' | 'email' | 'phone' | 'description'>
type Theme = 'dark' | 'light'
type AppStore = {
  requests: AppRequest[]
  lastCreatedId: string | null
  isAdminAuthenticated: boolean
  theme: Theme
  createRequest: (input: NewRequest) => AppRequest
  verifyRequest: (id: string, token: string) => AppRequest | undefined
  getRequest: (id: string) => AppRequest | undefined
  updateRequest: (id: string, changes: EditableFields) => void
  transitionRequest: (id: string, status: RequestStatus) => boolean
  signIn: (email: string, password: string) => boolean
  signOut: () => void
  toggleTheme: () => void
}

const AppStoreContext = createContext<AppStore | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<AppRequest[]>([])
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false)
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    // Recupera a preferência salva no localStorage na primeira montagem.
    // O estado inicial é mantido como 'dark' para coincidir com o render do
    // servidor e evitar erros de hidratação; o tema salvo é aplicado logo em
    // seguida, ainda antes da primeira pintura significativa.
    try {
      const stored = localStorage.getItem('escora-theme') as Theme | null
      if (stored && stored !== theme) {
        setTheme(stored)
      }
    } catch {}
    // Espelha o tema no elemento raiz do documento para que o CSS de :root
    // e de html.theme-light entrem em vigor imediatamente (sem flash).
    try {
      const root = document.documentElement
      root.dataset.theme = theme
      root.classList.toggle('theme-light', theme === 'light')
    } catch {}
  }, [])

  function persistTheme(next: Theme) {
    try {
      localStorage.setItem('escora-theme', next)
    } catch {}
  }

  function createRequest(input: NewRequest) {
    const now = new Date().toISOString()
    const id = `ESC-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    const request: AppRequest = {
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
    <AppStoreContext.Provider value={{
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
      toggleTheme: () => {
        const next = theme === 'dark' ? 'light' : 'dark'
        setTheme(next)
        persistTheme(next)
      },
    }}>
      {children}
    </AppStoreContext.Provider>
  )
}

export function useAppStore() {
  const store = useContext(AppStoreContext)
  if (!store) throw new Error('useAppStore precisa estar dentro de AppStoreProvider.')
  return store
}
