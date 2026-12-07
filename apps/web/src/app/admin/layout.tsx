'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { api, getAccessToken } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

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

  // Don't render anything while checking auth
  if (isLoading) {
    return (
      <html lang="pt-BR">
        <body className="min-h-screen bg-gray-50">
          <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" aria-label="Loading" />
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
      <body className="min-h-screen bg-gray-50">
        {isAuthenticated && (
          <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center gap-8">
                  <Link href="/admin/requests" className="text-xl font-bold text-gray-900">
                    Escoramento Admin
                  </Link>
                  <nav className="hidden md:flex items-center gap-6">
                    <Link
                      href="/admin/requests"
                      className={`text-sm font-medium transition-colors ${
                        pathname === '/admin/requests' || pathname.startsWith('/admin/requests/')
                          ? 'text-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Requests
                    </Link>
                  </nav>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500 hidden sm:block">{userEmail}</span>
                  <Button variant="secondary" size="sm" onClick={handleLogout}>
                    Logout
                  </Button>
                </div>
              </div>
            </div>
          </header>
        )}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
      </body>
    </html>
  );
}