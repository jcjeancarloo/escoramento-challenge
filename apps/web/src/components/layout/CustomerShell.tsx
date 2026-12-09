'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HardHat, LockKeyhole, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';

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

interface CustomerShellProps {
  children: React.ReactNode;
}

export function CustomerShell({ children }: CustomerShellProps) {
  const { theme } = useTheme();
  const pathname = usePathname();

  return (
    <div className={`app-root theme-${theme}`}>
      <header className="customer-header">
        <Brand />
        <nav className="customer-nav" aria-label="Navegação do cliente">
          <Link className={pathname === '/' ? 'active' : ''} href="/">
            Início
          </Link>
          <Link className={pathname.startsWith('/customer/new') || pathname.includes('confirmation') ? 'active' : ''} href="/customer/new">
            Nova solicitação
          </Link>
          <Link className={pathname.includes('/track') ? 'active' : ''} href="/customer/track">
            Acompanhar pedido
          </Link>
        </nav>
        <div className="header-tools">
          <ThemeToggle />
          <Link className="admin-entry" href="/admin/login">
            <LockKeyhole size={14} /> Área administrativa
          </Link>
        </div>
      </header>
      <main className="customer-main">{children}</main>
      <footer className="customer-footer">
        <Brand light />
        <span>Os dados ficam disponíveis somente nesta aba.</span>
        <span>© 2026 Escora</span>
      </footer>
    </div>
  );
}