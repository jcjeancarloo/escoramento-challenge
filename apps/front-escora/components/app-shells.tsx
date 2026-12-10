'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  ClipboardList, HardHat, LayoutDashboard, LockKeyhole,
  LogOut, Moon, Sun, Wrench,
} from 'lucide-react'
import { useDemoStore } from '@/components/demo-store'
import { useAdminSession } from '@/components/providers/admin-session-provider'
import { useAdminLogout } from '@/lib/queries/admin'

function ThemeToggle({ theme, toggleTheme }: { theme: 'dark' | 'light'; toggleTheme: () => void }) {
  return (
    <button className="theme-toggle w-[32px] h-[32px] flex-none grid place-items-center rounded-[5px] border-0 p-0" onClick={toggleTheme} aria-label={`Ativar tema ${theme === 'dark' ? 'claro' : 'escuro'}`}>
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}

function Brand({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link className={`brand inline-flex items-center gap-[10px] text-[var(--foreground)] flex-none ${className ?? ''}`} href="/" aria-label="Escora, início">
      <span className="brand-mark w-[34px] h-[34px] grid place-items-center rounded-[8px] bg-[var(--accent)] text-[var(--background)]"><HardHat size={18} /></span>
      <span className="brand-copy flex flex-col leading-1">
        <strong className="text-[19px] tracking-[-1.2px] font-[800]">escora<span style={{ color: 'var(--accent)' }}>.</span></strong>
        <small className="mt-[5px] text-[var(--muted-foreground)] text-[7px] tracking-[1.1px] font-[700]">OPERAÇÃO DE LOCAÇÃO</small>
      </span>
    </Link>
  )
}

export function CustomerShell({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useDemoStore()
  const pathname = usePathname()
  const navLinkClass = (active: boolean) => active
    ? 'text-[var(--foreground)] text-[12px] font-[600] px-0 py-[10px] hover:text-[var(--foreground)] transition-color duration-166'
    : 'text-[var(--muted-foreground)] text-[12px] font-[600] px-0 py-[10px] hover:text-[var(--foreground)] transition-color duration-166'
  return (
    <div className={`app-root min-h-[100vh] bg-[var(--background)] text-[var(--foreground)] theme-${theme} transition-all duration-240`}>
      <header className="customer-header min-h-[78px] px-0 gap-[28px] flex items-center justify-between border-b border-border pl-[max(32px,calc((100%-1160px)/2))] pr-[max(32px,calc((100%-1160px)/2))]">
        <Brand />
        <nav className="customer-nav flex items-center gap-[25px] mx-auto">
          <Link className={navLinkClass(pathname === '/')} href="/">Início</Link>
          <Link className={navLinkClass(pathname.startsWith('/customer/new') || pathname.includes('confirmation'))} href="/customer/new">Nova solicitação</Link>
          <Link className={navLinkClass(pathname.includes('/track'))} href="/customer/track">Acompanhar pedido</Link>
        </nav>
        <div className="header-tools flex items-center gap-[15px]">
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          <Link className="admin-entry inline-flex items-center gap-[7px] border-l border-border pl-[15px] text-[var(--muted-foreground)] text-[11px] font-[600] whitespace-nowrap hover:text-[var(--foreground)] transition-color duration-166" href="/admin/login"><LockKeyhole size={14} /> Área administrativa</Link>
        </div>
      </header>
      <main className="customer-main min-h-[calc(100vh-170px)]">{children}</main>
      <footer className="customer-footer min-h-[65px] px-0 gap-[20px] flex items-center justify-between border-t border-border text-[var(--muted-foreground)] text-[9px] py-[12px] pl-[max(32px,calc((100%-1160px)/2))] pr-[max(32px,calc((100%-1160px)/2))]">
        <Brand light /><span>Os dados ficam disponíveis somente nesta aba.</span><span>© 2026 Escora</span>
      </footer>
    </div>
  )
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { token, setToken } = useAdminSession()
  const { mutate: logout, isPending: logoutPending } = useAdminLogout({
    onSuccess: () => {
      setToken(null)
    },
  })
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const pathname = usePathname()
  const selectedId = pathname.split('/')[3]
  const showAdminNavigation = !!token && !pathname.startsWith('/admin/login')
  const navLinkClass = (active: boolean) => active
    ? 'bg-[var(--surface)] text-[var(--foreground)] min-h-[38px] px-[10px] flex items-center gap-[10px] rounded-[5px] text-[10px] font-[600] hover:bg-[var(--surface-raised)] hover:text-[var(--foreground)] transition-all duration-166'
    : 'text-[var(--muted-foreground)] min-h-[38px] px-[10px] flex items-center gap-[10px] rounded-[5px] text-[10px] font-[600] hover:bg-[var(--surface-raised)] hover:text-[var(--foreground)] transition-all duration-166'

  return (
    <div className={`app-root theme-${theme} admin-app min-h-[100vh]`}>
      <div className={`admin-frame ${showAdminNavigation ? 'admin-authenticated' : ''} min-h-[calc(100vh-33px)] grid grid-cols-[${showAdminNavigation ? '230px' : 'minmax(0,1fr)'}_minmax(0,1fr)]`}>
        {showAdminNavigation && (
          <aside className="admin-sidebar sticky top-0 h-[calc(100vh-0px)] px-[24px] py-[15px] flex flex-col border-r border-border bg-[var(--background)]">
            <Brand light className="pb-[27px] px-[7px]" />
            <div className="sidebar-label px-[9px] pb-[9px] pt-[13px] text-[var(--muted-foreground)] text-[8px] tracking-[1px] font-[700]">ESPAÇO DE TRABALHO</div>
            <nav className="admin-nav flex flex-col gap-[4px]" aria-label="Navegação administrativa">
              <Link className={navLinkClass(pathname === '/admin/overview')} href="/admin/overview">
                <LayoutDashboard size={17} /> Visão geral
              </Link>
              <Link className={navLinkClass(pathname === '/admin/requests' || (!!selectedId && selectedId !== 'requests'))} href="/admin/requests">
                <ClipboardList size={17} /> Solicitações
              </Link>
            </nav>
            {selectedId && selectedId !== 'requests' && (
              <div className="sidebar-context mt-[20px] mx-[8px] px-[10px] flex flex-col gap-[7px] border border-border rounded-[6px] bg-[var(--surface)]">
                <span className="text-[var(--muted-foreground)] text-[7px] tracking-[1px] font-[700]">SELECIONADA</span>
                <strong className="font-mono text-[9px] overflow-anywhere">{selectedId}</strong>
                <Link href={`/admin/requests/${selectedId}`} className="text-[var(--accent)] text-[9px]">Detalhes do pedido</Link>
              </div>
            )}
            <div className="sidebar-bottom mt-auto px-[4px] pb-[2px] pt-[14px] flex items-center gap-[9px] border-t border-border">
              <div className="demo-user-avatar w-[29px] h-[29px] flex-none grid place-items-center rounded-[50%] bg-[var(--surface-raised)] text-[var(--accent)] text-[11px] font-[700]">A</div>
              <div className="demo-user-copy min-w-0 flex flex-col gap-[3px] flex-1">
                <strong className="text-[var(--foreground)] text-[9px] overflow-hidden text-ellipsis whitespace-nowrap">Admin</strong>
                <span className="text-[var(--muted-foreground)] text-[8px]">Sessão ativa</span>
              </div>
              <button
                className="icon-button w-[30px] h-[30px] flex-none grid place-items-center border border-transparent rounded-[5px] bg-transparent text-[var(--muted-foreground)] hover:border-[var(--border)] hover:text-[var(--foreground)] transition-transform duration-166"
                onClick={() => { logout(); setToken(null) }}
                disabled={logoutPending}
                aria-label="Encerrar sessão"
              >
                <LogOut size={16} />
              </button>
            </div>
          </aside>
        )}
        <section className="admin-main-column min-w-0">
          <header className="admin-topbar sticky z-[3] top-0 min-h-[57px] px-[26px] flex items-center justify-between gap-[20px] border-b border-border bg-[var(--background)]">
            <div className="admin-breadcrumb flex items-center gap-[9px] text-[var(--muted-foreground)] text-[10px] items-center gap-[9px]">
              <Wrench size={15} className="text-[var(--accent)]" /><span>Operação</span><span className="crumb-separator opacity-50">/</span>
              <strong className="text-[var(--foreground)] font-[600]">
                {pathname.includes('/login') ? 'Acesso' : pathname === '/admin/overview' ? 'Visão geral' : selectedId && selectedId !== 'requests' ? 'Solicitação' : 'Solicitações'}
              </strong>
            </div>
            <div className="header-tools flex items-center gap-[16px]">
              <ThemeToggle theme={theme} toggleTheme={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))} />
              {showAdminNavigation && (
                <button
                  className="top-logout inline-flex items-center gap-[7px] border-0 bg-transparent text-[var(--muted-foreground)] text-[11px] font-[600] whitespace-nowrap hover:text-[var(--foreground)] transition-color duration-166"
                  onClick={() => { logout(); setToken(null) }}
                  disabled={logoutPending}
                >
                  <LogOut size={15} /><span>Sair</span>
                </button>
              )}
            </div>
          </header>
          <main className="admin-content w-[min(1150px,100%)] mx-auto px-[26px] pb-[54px] pt-[27px]">{children}</main>
        </section>
      </div>
    </div>
  )
}
