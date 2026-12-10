'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

interface AdminSessionContextValue {
  token: string | null
  setToken: (token: string | null) => void
}

const AdminSessionContext =
  createContext<AdminSessionContextValue | null>(null)

export function AdminSessionProvider({
  children,
}: {
  children: ReactNode
}) {
  const [token, setToken] = useState<string | null>(null)

  return (
    <AdminSessionContext.Provider value={{ token, setToken }}>
      {children}
    </AdminSessionContext.Provider>
  )
}

export function useAdminSession() {
  const ctx = useContext(AdminSessionContext)
  if (!ctx) {
    throw new Error('useAdminSession deve ser usado dentro de AdminSessionProvider.')
  }
  return ctx
}
