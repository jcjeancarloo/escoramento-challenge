'use client';

import { ThemeProvider } from './ThemeProvider';
import { AuthProvider } from '@/hooks/useAuth';
import { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}
