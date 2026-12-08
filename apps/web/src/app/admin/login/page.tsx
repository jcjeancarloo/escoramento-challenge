'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { validateAdminLogin } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/admin/requests';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check if already authenticated
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        try {
          await api.listRequests({ page: 1, limit: 1 });
          setIsAuthenticated(true);
          router.push(redirect);
        } catch {
          // Token invalid, stay on login
        }
      }
    };
    checkAuth();
  }, [router, redirect]);

  // Redirect if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirect);
    }
  }, [isAuthenticated, router, redirect]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError('');
    setEmailError('');
    setPasswordError('');

    const validation = validateAdminLogin({ email, password });
    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      if (errors.email && errors.email[0]) setEmailError(errors.email[0]);
      if (errors.password && errors.password[0]) setPasswordError(errors.password[0]);
      return;
    }

    setIsLoading(true);

    try {
      await api.adminLogin(email, password);
      setIsAuthenticated(true);
    } catch (error: unknown) {
      const apiError = error as { message?: string; status?: number };
      if (apiError.status === 401) {
        setGeneralError('Invalid email or password');
      } else {
        setGeneralError(apiError.message || 'An error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] py-12 px-4 sm:px-6 lg:px-8">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Skeleton variant="text" width="40%" height="2rem" className="mx-auto" />
            <Skeleton variant="text" width="60%" height="1rem" className="mx-auto mt-2" />
          </CardHeader>
          <CardContent>
            <form className="space-y-4" aria-hidden="true">
              <Skeleton variant="rectangular" height="2.5rem" />
              <Skeleton variant="rectangular" height="2.5rem" />
              <Skeleton variant="rectangular" height="3rem" />
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] flex">
      {/* Branding Panel - Hidden on mobile */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-12 bg-[var(--color-surface)] border-r border-[var(--color-border)] relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 bg-[var(--color-primary-light)]/10" aria-hidden="true" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-[var(--color-primary)]/5 rounded-full blur-3xl" aria-hidden="true" />
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-[var(--color-success)]/5 rounded-full blur-3xl" aria-hidden="true" />

        <div className="relative z-10 max-w-sm text-center">
          <div className="w-20 h-20 mx-auto mb-8 bg-[var(--color-primary)] rounded-2xl flex items-center justify-center shadow-xl">
            <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-[var(--color-text)] mb-4">Escoramento Admin</h1>
          <p className="text-lg text-[var(--color-text-muted)] mb-8 max-w-md mx-auto">
            Professional equipment rental request management. Monitor, review, and approve requests with a streamlined workflow.
          </p>
          <div className="grid grid-cols-3 gap-6 text-center">
            <div className="p-4 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]">
              <p className="text-2xl font-bold text-[var(--color-primary)]">100+</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Requests Processed</p>
            </div>
            <div className="p-4 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]">
              <p className="text-2xl font-bold text-[var(--color-success)]">99.9%</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Uptime</p>
            </div>
            <div className="p-4 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]">
              <p className="text-2xl font-bold text-[var(--color-info)]">24/7</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Support</p>
            </div>
          </div>
        </div>
      </div>

      {/* Login Form Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center lg:text-left">
            <div className="lg:hidden mb-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-[var(--color-primary)] rounded-xl flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              </div>
            </div>
            <h1 className="text-2xl font-bold text-[var(--color-text)]">Welcome Back</h1>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">Sign in to access the admin dashboard</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {generalError && (
                <div
                  className="p-3 text-sm text-[var(--color-error)] bg-[var(--color-error-bg)] border border-[var(--color-error-border)] rounded-lg flex items-center gap-2"
                  role="alert"
                >
                  <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                  </svg>
                  {generalError}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-medium text-[var(--color-text-muted)]">
                  Email Address
                </label>
                <Input
                  id="email"
                  label=""
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  error={emailError}
                  placeholder="admin@escoramento.local"
                  autoComplete="email"
                  required
                  disabled={isLoading}
                  className="mt-1"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium text-[var(--color-text-muted)]">
                    Password
                  </label>
                </div>
                <Input
                  id="password"
                  label=""
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  error={passwordError}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  className="mt-1"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                Sign In
              </Button>
            </form>
          </CardContent>
          <CardFooter className="text-center lg:text-left border-t pt-4">
            <p className="text-xs text-[var(--color-text-muted)]">
              Default credentials: <code className="font-mono bg-[var(--color-surface-hover)] px-1.5 py-0.5 rounded">admin@escoramento.local</code> / <code className="font-mono bg-[var(--color-surface-hover)] px-1.5 py-0.5 rounded">admin123</code>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}