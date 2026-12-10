'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

const SESSION_KEY = 'escora_admin_session'

interface AdminSessionData {
  authenticated: boolean
  email: string | null
}

interface AdminSessionContextValue {
  isAuthenticated: boolean
  email: string | null
  login: (email: string, password: string) => boolean
  logout: () => void
}

const AdminSessionContext =
  createContext<AdminSessionContextValue | null>(null)

export function AdminSessionProvider({
  children,
}: {
  children: ReactNode
}) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [email, setEmail] = useState<string | null>(null)

  // Hydrate session from sessionStorage on mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY)
      if (raw) {
        const data: AdminSessionData = JSON.parse(raw)
        if (data.authenticated && data.email) {
          setIsAuthenticated(true)
          setEmail(data.email)
        }
      }
    } catch {
      // Ignore malformed session storage
    }
  }, [])

  function login(loginEmail: string, password: string): boolean {
    if (loginEmail === 'admin@escora.demo' && password === 'escora123') {
      const data: AdminSessionData = { authenticated: true, email: loginEmail }
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(data))
      } catch {
        // sessionStorage may be unavailable in some environments
      }
      setIsAuthenticated(true)
      setEmail(loginEmail)
      return true
    }
    return false
  }

  function logout(): void {
    try {
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore
    }
    setIsAuthenticated(false)
    setEmail(null)
  }

  return (
    <AdminSessionContext.Provider value={{ isAuthenticated, email, login, logout }}>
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
