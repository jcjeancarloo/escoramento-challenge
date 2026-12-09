'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { api, getAccessToken } from '@/lib/api';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ThemeProvider } from '@/components/providers/ThemeProvider';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const token = getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        // Verify token by making a simple API call
        await api.listRequests({ page: 1, limit: 1 });
        setIsAuthenticated(true);
        // Decode JWT to get email (simple base64 decode of payload)
        const tokenParts = token.split('.');
        if (tokenParts.length === 3 && tokenParts[1]) {
          const payload = JSON.parse(atob(tokenParts[1]));
          setUserEmail(payload.email);
        }
      } catch {
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleLogout = async () => {
    await api.adminLogout();
    setIsAuthenticated(false);
    setUserEmail(null);
    router.push('/admin/login');
    router.refresh();
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // Don't render anything while checking auth
  if (isLoading) {
    return (
      <html lang="pt-BR">
        <body className="min-h-screen bg-[var(--color-bg)]">
          <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
            <div
              className="animate-spin rounded-full h-8 w-8 border-3 border-[var(--color-primary)] border-t-transparent"
              aria-label="Carregando"
            />
          </div>
        </body>
      </html>
    );
  }

  // Redirect to login if not authenticated and not on login page
  if (!isAuthenticated && pathname !== '/admin/login') {
    return null; // Middleware will handle redirect
  }

  // Redirect to requests if authenticated and on login page
  if (isAuthenticated && pathname === '/admin/login') {
    return null; // Will be redirected by useEffect in login page
  }

  return (
    <html lang="pt-BR">
      <head>
        {/* Theme initialization script to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var isDark = theme ? theme === 'dark' : systemDark;
                  document.documentElement.classList.toggle('dark', isDark);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--color-bg)]">
        <ThemeProvider>
          {isAuthenticated && (
            <div className="app-layout">
              <Sidebar
                isOpen={sidebarOpen}
                onClose={closeSidebar}
                collapsed={sidebarCollapsed}
                onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
              />
              <div className={`app-main ${sidebarCollapsed ? 'expanded' : ''}`}>
                <Header
                  userEmail={userEmail}
                  onLogout={handleLogout}
                  onToggleSidebar={toggleSidebar}
                  sidebarOpen={sidebarOpen}
                />
                <main className="app-content" role="main">
                  {children}
                </main>
              </div>
            </div>
          )}
        </ThemeProvider>
      </body>
    </html>
  );
}