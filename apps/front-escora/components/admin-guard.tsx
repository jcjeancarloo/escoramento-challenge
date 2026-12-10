'use client'

import Link from 'next/link'
import { LockKeyhole } from 'lucide-react'
import { useAdminSession } from '@/components/providers/admin-session-provider'

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAdminSession()
  if (!isAuthenticated) return (
    <section className="access-gate bg-card border border-border rounded-[9px] max-w-[520px] mx-auto px-[26px] pt-[55px] pb-[55px] text-center">
      <span className="gate-icon w-[43px] h-[43px] grid place-items-center rounded-[8px] bg-[var(--surface-raised)] text-[var(--accent)] mb-[15px]"><LockKeyhole size={20} /></span>
      <h1 className="mt-[0] mb-[8px] text-[21px] tracking-[-0.7px]">Acesso restrito</h1>
      <p className="mt-[0] mb-[19px] text-[var(--muted-foreground)] text-[var(--font-size-label)] leading-[1.65]">Entre para abrir a área administrativa.</p>
      <Link className="button button-primary min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166" href="/admin/login">
        Ir para o login
      </Link>
    </section>
  )
  return children
}
