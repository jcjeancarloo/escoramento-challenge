'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ClipboardList, HardHat, LogOut, Moon, Sun, Wrench } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useAuth } from '@/hooks/useAuth';

function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link className={`brand ${light ? 'brand-light' : ''}`} href="/" aria-label="Escora, início">
      <span className="brand-mark">
        <HardHat size={18} />
      </span>
      <span className="brand-copy">
        <strong>escora<span>.</span></strong>
        <small>OPERAÇÃO DE LOCAÇÃO</small>
      </span>
    </Link>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button className="theme-toggle" onClick={toggleTheme} aria-label={`Ativar tema ${theme === 'dark' ? 'claro' : 'escuro'}`}>
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

interface AdminShellProps {
  children: React.ReactNode;
}

export function AdminShell({ children }: AdminShellProps) {
  const { theme } = useTheme();
  const { isAuthenticated, signOut } = useAuth();
  const pathname = usePathname();
  const selectedId = pathname.split('/')[3];
  const showAdminNavigation = isAuthenticated && !pathname.startsWith('/admin/login');

  return (
    <div className={`app-root theme-${theme} admin-app`}>
      <div className={`admin-frame ${showAdminNavigation ? 'admin-authenticated' : ''}`}>
        {showAdminNavigation && (
          <aside className="admin-sidebar">
            <Brand light />
            <div className="sidebar-label">ESPAÇO DE TRABALHO</div>
            <nav className="admin-nav" aria-label="Navegação administrativa">
              <Link
                className={pathname === '/admin/overview' ? 'active' : ''}
                href="/admin/overview"
              >
                <LayoutDashboard size={17} /> Visão geral
              </Link>
              <Link
                className={pathname === '/admin/requests' || (!!selectedId && selectedId !== 'requests') ? 'active' : ''}
                href="/admin/requests"
              >
                <ClipboardList size={17} /> Solicitações
              </Link>
            </nav>
            {selectedId && selectedId !== 'requests' && (
              <div className="sidebar-context">
                <span>SELECIONADA</span>
                <strong>{selectedId}</strong>
                <Link href={`/admin/requests/${selectedId}`}>Detalhes do pedido</Link>
              </div>
            )}
            <div className="sidebar-bottom">
              <div className="demo-user-avatar">A</div>
              <div className="demo-user-copy">
                <strong>Admin</strong>
                <span>Sessão ativa</span>
              </div>
              <button className="icon-button" onClick={signOut} aria-label="Encerrar sessão">
                <LogOut size={16} />
              </button>
            </div>
          </aside>
        )}
        <section className="admin-main-column">
          <header className="admin-topbar">
            <div className="admin-breadcrumb">
              <Wrench size={15} />
              <span>Operação</span>
              <span className="crumb-separator">/</span>
              <strong>
                {pathname.includes('/login')
                  ? 'Acesso'
                  : pathname === '/admin/overview'
                  ? 'Visão geral'
                  : selectedId && selectedId !== 'requests'
                  ? 'Solicitação'
                  : 'Solicitações'}
              </strong>
            </div>
            <div className="header-tools">
              <ThemeToggle />
              {showAdminNavigation && (
                <button className="top-logout" onClick={signOut}>
                  <LogOut size={15} />
                  <span>Sair</span>
                </button>
              )}
            </div>
          </header>
          <main className="admin-content">{children}</main>
        </section>
      </div>
    </div>
  );
}