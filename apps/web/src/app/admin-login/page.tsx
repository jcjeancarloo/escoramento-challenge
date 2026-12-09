import { Suspense } from 'react';
import LoginForm from './LoginForm';

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="animate-pulse space-y-6">
            <div className="h-12 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]" />
            <div className="h-10 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]" />
            <div className="h-10 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]" />
            <div className="h-14 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]" />
          </div>
        </div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}