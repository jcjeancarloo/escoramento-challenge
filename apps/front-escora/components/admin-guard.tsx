'use client'

import Link from 'next/link'
import { LockKeyhole } from 'lucide-react'
import { useDemoStore } from '@/components/demo-store'

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isAdminAuthenticated } = useDemoStore()
  if (!isAdminAuthenticated) return <section className="access-gate surface"><span className="gate-icon"><LockKeyhole size={20} /></span><h1>Acesso restrito</h1><p>Entre para abrir a área administrativa nesta sessão.</p><Link className="button button-primary" href="/admin/login">Ir para o login</Link></section>
  return children
}
