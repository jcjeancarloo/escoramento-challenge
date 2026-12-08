'use client';

import { useState, FormEvent, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { TrackQuerySchema, type TrackResponse } from '@escoramento/contracts';
import { api, ApiError } from '@/lib/api';
import { Button, Input, Card, CardContent, Alert, Skeleton } from '@/components/ui';

interface FormData {
  requestId: string;
  token: string;
}

interface FormErrors {
  requestId?: string;
  token?: string;
  submit?: string;
}

const initialFormData: FormData = {
  requestId: '',
  token: '',
};

const statusLabels: Record<string, string> = {
  PENDING: 'Pending',
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved',
  CANCELLED: 'Cancelled',
};

const statusVariants: Record<string, 'success' | 'warning' | 'error' | 'info'> = {
  PENDING: 'warning',
  UNDER_REVIEW: 'info',
  APPROVED: 'success',
  CANCELLED: 'error',
};

export default function TrackPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TrackResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validateField = (name: keyof FormData, value: string) => {
    if (name === 'token') {
      const fieldSchema = TrackQuerySchema.shape.token;
      const result = fieldSchema.safeParse(value);
      if (!result.success) {
        return result.error.errors[0]?.message || 'Invalid token';
      }
    }
    if (name === 'requestId') {
      // Basic UUID validation
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(value)) {
        return 'Invalid Request ID format';
      }
    }
    return undefined;
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error on change
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    // Clear result when user starts typing
    if (result) {
      setResult(null);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    (Object.keys(formData) as Array<keyof FormData>).forEach((key) => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const response: TrackResponse = await api.trackRequest(formData);
      setResult(response);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 404) {
          setSubmitError('Request not found or invalid token. Please check your credentials.');
        } else if (error.status === 400) {
          setSubmitError('Invalid request. Please check your Request ID and token.');
        } else {
          setSubmitError(error.message || 'Failed to track request. Please try again.');
        }
      } else {
        setSubmitError('An unexpected error occurred. Please try again.');
      }
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Render skeleton while loading result
  const renderResultSkeleton = () => (
    <div className="space-y-6">
      <Alert variant="success" title="Request Found">
        <p className="text-sm">
          Here is the current status of your request:
        </p>
      </Alert>

      <div className="bg-[var(--color-surface-hover)] rounded-lg p-6">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="sm:col-span-2">
            <Skeleton variant="text" width="30%" height="0.75rem" />
            <Skeleton variant="text" width="40%" height="1rem" className="mt-1" />
          </div>
          <div>
            <Skeleton variant="text" width="30%" height="0.75rem" />
            <Skeleton variant="rectangular" height="2.5rem" className="mt-1" />
          </div>
          <div>
            <Skeleton variant="text" width="30%" height="0.75rem" />
            <Skeleton variant="text" width="50%" height="1rem" className="mt-1" />
          </div>
          <div>
            <Skeleton variant="text" width="30%" height="0.75rem" />
            <Skeleton variant="text" width="50%" height="1rem" className="mt-1" />
          </div>
        </dl>
      </div>
    </div>
  );

  const handleNewSearch = () => {
    setFormData(initialFormData);
    setErrors({});
    setResult(null);
    setSubmitError(null);
  };

  return (
    <main className="container min-h-screen flex items-center justify-center py-12">
      <Card className="w-full max-w-2xl">
        <CardContent className="py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[var(--color-text)]">Track Request Status</h1>
            <p className="text-[var(--color-text-muted)] mt-2">
              Enter your Request ID and Consultation Token to check the status
            </p>
          </div>

          {!result ? (
            <>
              {submitError && (
                <Alert variant="error" className="mb-6" title="Error">
                  {submitError}
                </Alert>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="space-y-5">
                  <Input
                    label="Request ID"
                    name="requestId"
                    type="text"
                    value={formData.requestId}
                    onChange={handleInputChange}
                    error={errors.requestId}
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    required
                    autoComplete="off"
                    disabled={isLoading}
                    testId="track-request-id-input"
                  />

                  <Input
                    label="Consultation Token"
                    name="token"
                    type="text"
                    value={formData.token}
                    onChange={handleInputChange}
                    error={errors.token}
                    placeholder="Enter your consultation token"
                    required
                    autoComplete="off"
                    disabled={isLoading}
                    testId="track-token-input"
                  />

                  <div className="pt-4">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full"
                      isLoading={isLoading}
                      disabled={isLoading}
                      testId="track-submit-button"
                    >
                      {isLoading ? 'Checking...' : 'Track Status'}
                    </Button>
                  </div>
                </div>
              </form>
            </>
          ) : (
            <>
              {isLoading ? (
                renderResultSkeleton()
              ) : (
                <div className="space-y-6">
                  <Alert variant="success" title="Request Found">
                    <p className="text-sm">
                      Here is the current status of your request:
                    </p>
                  </Alert>

                  <div className="bg-[var(--color-surface-hover)] rounded-lg p-6">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Request ID</dt>
                        <dd className="mt-1 font-mono text-sm text-[var(--color-text)] break-all">{result.requestId}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Status</dt>
                        <dd className="mt-1">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium">
                            <span className={`bg-[var(--color-${statusVariants[result.status]}-bg)] text-[var(--color-${statusVariants[result.status]})]`}>
                              {statusLabels[result.status] || result.status}
                            </span>
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Created At</dt>
                        <dd className="mt-1 text-sm text-[var(--color-text)]">
                          {new Date(result.createdAt).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Last Updated</dt>
                        <dd className="mt-1 text-sm text-[var(--color-text)]">
                          {new Date(result.updatedAt).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-4">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="flex-1"
                      onClick={handleNewSearch}
                    >
                      New Search
                    </Button>
                    <Button
                      variant="primary"
                      size="lg"
                      className="flex-1"
                      onClick={() => router.push('/customer/new')}
                    >
                      Create New Request
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
            <a href="/" className="text-[var(--color-primary)] hover:underline">
              ← Back to home
            </a>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}