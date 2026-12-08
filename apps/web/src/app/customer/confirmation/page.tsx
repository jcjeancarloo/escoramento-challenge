'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, Button, Alert, Skeleton } from '@/components/ui';
import type { CreateRequestResponse } from '@escoramento/contracts';

export default function ConfirmationPage() {
  const router = useRouter();
  const [data, setData] = useState<CreateRequestResponse | null>(null);
  const [tokenCopied, setTokenCopied] = useState(false);
  const hasProcessedRef = useRef(false);

  useEffect(() => {
    // Prevent double execution in React 18 strict mode
    if (hasProcessedRef.current) {
      return;
    }
    hasProcessedRef.current = true;

    // Try to get data from navigation state (when coming from form submission)
    // Since we can't directly access router state in App Router, we'll use sessionStorage
    const storedData = sessionStorage.getItem('confirmationData');
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData) as CreateRequestResponse;
        setData(parsed);
        // Don't remove from sessionStorage immediately - let it be overwritten on next submission
        // sessionStorage.removeItem('confirmationData');
      } catch {
        // Invalid data, redirect to track page
        router.push('/customer/track');
      }
    } else {
      // No data, redirect to track page
      router.push('/customer/track');
    }
  }, [router]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setTokenCopied(true);
      setTimeout(() => setTokenCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setTokenCopied(true);
      setTimeout(() => setTokenCopied(false), 2000);
    }
  };

  if (!data) {
    return (
      <main className="container min-h-screen flex items-center justify-center py-12">
        <Card className="w-full max-w-md">
          <CardContent className="py-12 text-center">
            <Skeleton variant="circular" width="3rem" height="3rem" className="mx-auto" />
            <Skeleton variant="text" width="60%" height="1rem" className="mx-auto mt-4" />
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="container min-h-screen flex items-center justify-center py-12">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-[var(--color-success-bg)] rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-[var(--color-success)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Request Submitted Successfully</h1>
          <p className="text-[var(--color-text-muted)] mt-2">
            Your rental request has been received and is now pending review.
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          <Alert variant="warning" title="Important: Save Your Consultation Token">
            <div className="space-y-3">
              <p className="text-sm">
                Your consultation token is shown <strong>only once</strong> on this page.
                It cannot be recovered later. Save it securely to track your request status.
              </p>
              <div className="p-3 bg-[var(--color-surface-hover)] rounded-lg">
                <label className="block text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider mb-1">
                  Consultation Token
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 font-mono text-sm bg-[var(--color-surface)] px-3 py-2 rounded border border-[var(--color-border)] break-all" data-testid="confirmation-token">
                    {data.consultationToken}
                  </code>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => copyToClipboard(data.consultationToken)}
                    disabled={tokenCopied}
                    aria-label={tokenCopied ? 'Copied to clipboard' : 'Copy token to clipboard'}
                    testId="confirmation-copy-token-button"
                  >
                    {tokenCopied ? (
                      <span className="text-[var(--color-success)]">Copied!</span>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                        </svg>
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </Alert>

          <div className="bg-[var(--color-surface-hover)] rounded-lg p-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Request ID</dt>
                <dd className="mt-1 font-mono text-sm text-[var(--color-text)] break-all" data-testid="confirmation-request-id">{data.requestId}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Status</dt>
                <dd className="mt-1 text-sm text-[var(--color-text)]">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--color-warning-bg)] text-[var(--color-warning)]" data-testid="confirmation-status">
                    {data.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Created At</dt>
                <dd className="mt-1 text-sm text-[var(--color-text)]">
                  {new Date(data.createdAt).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Message</dt>
                <dd className="mt-1 text-sm text-[var(--color-text-muted)]">{data.message}</dd>
              </div>
            </dl>
          </div>

          <Alert variant="info" className="text-sm">
            <p>
              Use the Request ID and Consultation Token on the
              <a href="/customer/track" className="text-[var(--color-primary)] hover:underline font-medium">
                status tracking page
              </a>
              to check the progress of your request.
            </p>
          </Alert>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={() => router.push('/customer/track')}
            >
              Track My Request
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={() => router.push('/customer/new')}
            >
              Create Another Request
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}