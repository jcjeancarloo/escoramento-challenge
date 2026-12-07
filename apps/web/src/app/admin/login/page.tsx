'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { validateAdminLogin } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/Card';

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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Admin Login</h1>
          <p className="mt-2 text-sm text-gray-600">Enter your credentials to access the admin panel</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {generalError && (
              <div
                className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg"
                role="alert"
              >
                {generalError}
              </div>
            )}

            <Input
              label="Email"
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
            />

            <Input
              label="Password"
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
            />

            <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
              Sign In
            </Button>
          </form>
        </CardContent>
        <CardFooter className="text-center">
          <p className="text-xs text-gray-500">
            Default credentials: admin@escoramento.local / admin123
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}