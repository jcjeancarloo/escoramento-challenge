'use client';

import { useState, FormEvent, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { TrackResponse, RequestResponse, RequestStatus } from '@/lib/validation';
import { trackQuerySchema } from '@/lib/validation';
import { Button, Input, Card, CardContent, CardHeader, Badge, Alert } from '@/components/ui';
import { Search, Loader2, FileText, Clock, AlertCircle, CheckCircle, XCircle, Info, Download, ChevronRight } from 'lucide-react';

const statusLabels: Record<string, string> = {
  PENDING: 'Pendente',
  UNDER_REVIEW: 'Em Análise',
  APPROVED: 'Aprovado',
  CANCELLED: 'Cancelado',
};

const statusColors: Record<string, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'info' | 'primary'> = {
  PENDING: 'warning',
  UNDER_REVIEW: 'info',
  APPROVED: 'success',
  CANCELLED: 'destructive',
};

const statusIcons: Record<string, React.ReactNode> = {
  PENDING: <Clock className="w-4 h-4" aria-hidden="true" />,
  UNDER_REVIEW: <Info className="w-4 h-4" aria-hidden="true" />,
  APPROVED: <CheckCircle className="w-4 h-4" aria-hidden="true" />,
  CANCELLED: <XCircle className="w-4 h-4" aria-hidden="true" />,
};

interface FormData {
  requestId: string;
  token: string;
}

interface FormErrors {
  requestId?: string;
  token?: string;
}

const initialFormData: FormData = {
  requestId: '',
  token: '',
};

export default function TrackPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<RequestResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validateField = (name: keyof FormData, value: string) => {
    if (name === 'token') {
      const fieldSchema = trackQuerySchema.shape.token;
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
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setResult(null);

    // Validate fields
    const newErrors: FormErrors = {};
    const requestIdError = validateField('requestId', formData.requestId);
    const tokenError = validateField('token', formData.token);
    if (requestIdError) newErrors.requestId = requestIdError;
    if (tokenError) newErrors.token = tokenError;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.trackRequest({ requestId: formData.requestId, token: formData.token });
      // Cast to RequestResponse since the backend may return full data for tracking
      setResult(response as unknown as RequestResponse);
    } catch (error: unknown) {
      const apiError = error as { message?: string; status?: number };
      if (apiError.status === 404) {
        setSubmitError('Request not found. Please check your Request ID and Consultation Token.');
      } else if (apiError.status === 401) {
        setSubmitError('Invalid Consultation Token. Please check your token and try again.');
      } else {
        setSubmitError(apiError.message || 'Failed to track request. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (type: string) => {
    if (type === 'application/pdf') {
      return <FileText className="w-8 h-8 text-[var(--color-error)]" aria-hidden="true" />;
    }
    return <FileText className="w-8 h-8 text-[var(--color-primary)]" aria-hidden="true" />;
  };

  return (
    <main className="container min-h-screen flex items-center justify-center py-12">
      <Card className="w-full max-w-2xl">
        <CardContent className="py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[var(--color-text)]">Track Request</h1>
            <p className="text-[var(--color-text-muted)] mt-2">Enter your Request ID and Consultation Token to check status</p>
          </div>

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
              />

              <div className="pt-4">
                <Button
                  type="submit"
                  variant="default"
                  size="lg"
                  className="w-full"
                  loading={isLoading}
                  disabled={isLoading}
                >
                  {isLoading ? 'Tracking...' : 'Track Request'}
                </Button>
              </div>
            </div>
          </form>

          {submitError && (
            <Alert variant="destructive" className="mt-6" title="Error">
              {submitError}
            </Alert>
          )}

          {result && (
            <div className="mt-8 space-y-6">
              {/* Status Card */}
              <Card className="bg-[var(--color-surface)] border-[var(--color-border)]">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-xl" style={{ backgroundColor: `var(--color-${statusColors[result.status]}-bg)`, border: `1px solid var(--color-${statusColors[result.status]}-border)` }}>
                        <Badge variant={statusColors[result.status]} dot className="text-sm px-3 py-1">
                          {statusLabels[result.status] || result.status}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text-muted)]">Current Status</p>
                        <p className="text-xl font-semibold text-[var(--color-text)]">{statusLabels[result.status] || result.status}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--color-text-muted)]">
                      <div className="flex items-center gap-1.5">
                        <span>Request ID: </span>
                        <code className="font-mono bg-[var(--color-surface-hover)] px-2 py-1 rounded border border-[var(--color-border)]">{result.requestId}</code>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Customer Info */}
              <Card>
                <CardHeader>
                  <h2 className="text-lg font-semibold text-[var(--color-text)]">Request Details</h2>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Customer Name</label>
                      <p className="mt-1 text-[var(--color-text)]">{result.customer.name}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Email</label>
                      <p className="mt-1 text-[var(--color-text)]">{result.customer.email}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Phone</label>
                      <p className="mt-1 text-[var(--color-text)]">{result.customer.phone}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Submitted</label>
                      <p className="mt-1 text-[var(--color-text)]">
                        {new Date(result.createdAt).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Description</label>
                    <div className="mt-1 p-4 bg-[var(--color-surface-hover)] rounded-lg">
                      <p className="text-[var(--color-text)] whitespace-pre-wrap">{result.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Attachments */}
              {result.attachments.length > 0 && (
                <Card>
                  <CardHeader>
                    <h2 className="text-lg font-semibold text-[var(--color-text)]">Attachments ({result.attachments.length})</h2>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2" role="list" aria-label="Attachments">
                      {result.attachments.map((attachment) => (
                        <div
                          key={attachment.fileId}
                          className="flex items-center justify-between p-4 bg-[var(--color-surface-hover)] rounded-lg border border-[var(--color-border)]"
                          role="listitem"
                        >
                          <div className="flex items-center gap-4 min-w-0 flex-1">
                            <div className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: `var(--color-${attachment.mimeType === 'application/pdf' ? 'error' : 'primary'}-bg)` }}>
                              {getFileIcon(attachment.mimeType)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--color-text)] truncate" title={attachment.originalName}>
                                {attachment.originalName}
                              </p>
                              <p className="text-xs text-[var(--color-text-muted)] flex items-center gap-2">
                                <span>{formatFileSize(attachment.size)}</span>
                                <span aria-hidden="true">·</span>
                                <time>{new Date(attachment.uploadedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
                              </p>
                            </div>
                          </div>
                          <a
                            href={`/api/public/requests/${result.requestId}/attachments/${attachment.fileId}/download?token=${formData.token}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Download ${attachment.originalName}`}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Download
                          </a>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Status History */}
              {result.statusHistory.length > 0 && (
                <Card>
                  <CardHeader>
                    <h2 className="text-lg font-semibold text-[var(--color-text)]">Status History</h2>
                  </CardHeader>
                  <CardContent>
                    <div className="relative">
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-[var(--color-border)]" aria-hidden="true" />
                      <div className="space-y-6 pl-12">
                        {result.statusHistory
                          .slice()
                          .reverse()
                          .map((transition, index) => {
                            const isLast = index === result.statusHistory.length - 1;
                            const toColor = statusColors[transition.to];
                            return (
                              <div key={index} className="relative">
                                <div className="absolute -left-12 w-8 h-8 rounded-full flex items-center justify-center border-2 border-[var(--color-surface)] z-10" style={{ backgroundColor: `var(--color-${toColor})` }}>
                                  {statusIcons[transition.to]}
                                </div>
                                {!isLast && (
                                  <div className="absolute -left-10 top-8 bottom-0 w-0.5 bg-[var(--color-border)]" aria-hidden="true" />
                                )}
                                <div className="bg-[var(--color-surface-hover)] rounded-lg p-4">
                                  <div className="flex items-center gap-3 flex-wrap">
                                    <span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">
                                      {new Date(transition.at).toLocaleDateString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                    <Badge variant={statusColors[transition.from]} className="flex-shrink-0">
                                      {statusLabels[transition.from] || transition.from}
                                    </Badge>
                                    <svg className="w-4 h-4 text-[var(--color-text-muted)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                    </svg>
                                    <Badge variant={statusColors[transition.to]} className="flex-shrink-0">
                                      {statusLabels[transition.to] || transition.to}
                                    </Badge>
                                  </div>
                                  <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                                    By {transition.by === 'admin' ? 'Admin' : 'Customer'}{' '}
                                    {transition.adminId ? `(${transition.adminId.slice(0, 8)}...)` : ''}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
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