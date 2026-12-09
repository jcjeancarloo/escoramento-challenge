'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import {
  RequestResponse,
  RequestStatus,
  UpdateRequestInput,
  Attachment,
} from '@/lib/validation';
import { validateUpdateRequest, validateStatusChange } from '@/lib/validation';
import { getStatusLabel, getValidTransitions } from '@/lib/validation';
import { Button, Input, SelectWrapper, Card, CardHeader, CardContent, Dialog, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogContent, FileUpload, Badge, Skeleton, SkeletonCard, Alert } from '@/components/ui';
import { FileText, Image, Download, Trash2, ChevronLeft, Loader2, Clock, AlertCircle, CheckCircle, XCircle, Info, Upload } from 'lucide-react';

interface FileWithPreview extends File {
  preview?: string;
  id: string;
}

export default function RequestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const requestId = params['id'] as string;

  const [request, setRequest] = useState<RequestResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editData, setEditData] = useState<UpdateRequestInput>({});
  const [editErrors, setEditErrors] = useState<Partial<Record<keyof UpdateRequestInput, string>>>({});
  const [isEditLoading, setIsEditLoading] = useState(false);

  // Status change modal state
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<RequestStatus | ''>('');
  const [isStatusLoading, setIsStatusLoading] = useState(false);

  // Attachment state
  const [uploadFiles, setUploadFiles] = useState<FileWithPreview[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Delete attachment confirmation
  const [deleteAttachmentId, setDeleteAttachmentId] = useState<string | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  const fetchRequest = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getRequest(requestId);
      setRequest(data);
    } catch (err: unknown) {
      const apiError = err as { message?: string; status?: number };
      if (apiError.status === 404) {
        setError('Request not found');
        router.push('/admin/requests');
      } else {
        setError(apiError.message || 'Failed to load request');
      }
    } finally {
      setIsLoading(false);
    }
  }, [requestId, router]);

  useEffect(() => {
    fetchRequest();
  }, [fetchRequest]);

  // Edit modal handlers
  const openEditModal = () => {
    if (!request) return;
    setEditData({
      name: request.customer.name,
      email: request.customer.email,
      phone: request.customer.phone,
      description: request.description,
    });
    setEditErrors({});
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateUpdateRequest(editData);
    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      const newErrors: Partial<Record<keyof UpdateRequestInput, string>> = {};
      (Object.keys(errors) as (keyof UpdateRequestInput)[]).forEach((key) => {
        const errorArray = errors[key as keyof typeof errors];
        newErrors[key] = errorArray?.[0] || '';
      });
      setEditErrors(newErrors);
      return;
    }

    setIsEditLoading(true);
    try {
      const updated = await api.updateRequest(requestId, editData);
      setRequest(updated);
      setIsEditModalOpen(false);
    } catch (err: unknown) {
      const apiError = err as { message?: string };
      setEditErrors({ description: apiError.message || 'Failed to update request' });
    } finally {
      setIsEditLoading(false);
    }
  };

  // Status change handlers
  const openStatusModal = () => {
    if (!request) return;
    const validTransitions = getValidTransitions(request.status);
    if (validTransitions.length > 0) {
      setNewStatus(validTransitions[0] as RequestStatus);
    }
    setIsStatusModalOpen(true);
  };

  const handleStatusConfirm = async () => {
    if (!newStatus) return;
    const validation = validateStatusChange({ status: newStatus });
    if (!validation.success) return;

    setIsStatusLoading(true);
    try {
      const updated = await api.changeStatus(requestId, newStatus);
      setRequest(updated);
      setIsStatusModalOpen(false);
      setNewStatus('');
    } catch (err: unknown) {
      const apiError = err as { message?: string };
      alert(apiError.message || 'Failed to change status');
    } finally {
      setIsStatusLoading(false);
    }
  };

  // Attachment handlers
  const handleFileUpload = async () => {
    if (uploadFiles.length === 0) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      for (const file of uploadFiles) {
        await api.uploadAttachment(requestId, file);
      }
      setUploadFiles([]);
      fetchRequest(); // Refresh to get updated attachments
    } catch (err: unknown) {
      const apiError = err as { message?: string };
      setUploadError(apiError.message || 'Failed to upload files');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAttachment = async (fileId: string) => {
    setIsDeleteLoading(true);
    try {
      await api.deleteAttachment(requestId, fileId);
      fetchRequest();
    } catch (err: unknown) {
      const apiError = err as { message?: string };
      alert(apiError.message || 'Failed to delete attachment');
    } finally {
      setIsDeleteLoading(false);
      setDeleteAttachmentId(null);
    }
  };

  const handleDownloadAttachment = async (attachment: Attachment) => {
    try {
      const { url } = await api.getSignedUrl(requestId, attachment.fileId);
      window.open(url, '_blank');
    } catch (err: unknown) {
      const apiError = err as { message?: string };
      alert(apiError.message || 'Failed to get download URL');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (type: string) => {
    if (type === 'application/pdf') {
      return (
        <FileText className="w-8 h-8 text-[var(--color-error)]" aria-hidden="true" />
      );
    }
    return (
      <Image className="w-8 h-8 text-[var(--color-primary)]" aria-hidden="true" />
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Skeleton variant="text" width="40%" height="2rem" />
            <Skeleton variant="text" width="30%" height="1rem" className="mt-1" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton variant="rectangular" width="120px" height="2.5rem" />
            <Skeleton variant="rectangular" width="120px" height="2.5rem" />
            <Skeleton variant="rectangular" width="140px" height="2.5rem" />
          </div>
        </div>

        {/* Status Banner Skeleton */}
        <SkeletonCard />

        {/* Customer Info & Description Skeleton */}
        <div className="grid gap-6 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>

        {/* Attachments Skeleton */}
        <SkeletonCard />

        {/* Status History Skeleton */}
        <SkeletonCard />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 mx-auto mb-4 bg-[var(--color-error-bg)] rounded-full flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-[var(--color-error)]" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">{error ? 'Error Loading Request' : 'Request Not Found'}</h1>
        <p className="mt-2 text-[var(--color-text-muted)] max-w-md mx-auto">
          {error || 'The request you are looking for does not exist or has been removed.'}
        </p>
        <Button variant="default" className="mt-6" onClick={() => router.push('/admin/requests')}>
          <ChevronLeft className="w-4 h-4 mr-2" aria-hidden="true" />
          Back to Requests
        </Button>
      </div>
    );
  }

  const validTransitions = getValidTransitions(request.status);
  const statusOptions = validTransitions.map((status) => ({
    value: status,
    label: getStatusLabel(status),
  }));

  const statusColors: Record<RequestStatus, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'info' | 'primary'> = {
    PENDING: 'warning',
    UNDER_REVIEW: 'info',
    APPROVED: 'success',
    CANCELLED: 'destructive',
  };

  const statusIcons: Record<RequestStatus, React.ReactNode> = {
    PENDING: <Clock className="w-4 h-4" aria-hidden="true" />,
    UNDER_REVIEW: <Info className="w-4 h-4" aria-hidden="true" />,
    APPROVED: <CheckCircle className="w-4 h-4" aria-hidden="true" />,
    CANCELLED: <XCircle className="w-4 h-4" aria-hidden="true" />,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Request Details</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">ID: {request.requestId}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => router.push('/admin/requests')}>
            <ChevronLeft className="w-4 h-4 mr-2" aria-hidden="true" />
            Back to List
          </Button>
          <Button onClick={openEditModal}>
            <Upload className="w-4 h-4 mr-2" aria-hidden="true" />
            Edit Request
          </Button>
          {validTransitions.length > 0 && (
            <Button variant="default" onClick={openStatusModal}>
              <Loader2 className="w-4 h-4 mr-2" aria-hidden="true" />
              Change Status
            </Button>
          )}
        </div>
      </div>

      {/* Status Banner */}
      <Card className="border-[var(--color-border)]">
        <CardContent className="py-4 px-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl" style={{ backgroundColor: `var(--color-${statusColors[request.status]}-bg)`, border: `1px solid var(--color-${statusColors[request.status]}-border)` }}>
                <Badge variant={statusColors[request.status]} dot className="text-sm px-3 py-1">
                  {getStatusLabel(request.status)}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--color-text-muted)]">Current Status</p>
                <p className="text-lg font-semibold text-[var(--color-text)]">{getStatusLabel(request.status)}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--color-text-muted)]">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" aria-hidden="true" />
                <span>Created: {new Date(request.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" aria-hidden="true" />
                <span>Updated: {new Date(request.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Customer Info */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-[var(--color-primary-bg)] text-[var(--color-primary)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text)]">Customer Information</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 p-2 rounded-lg bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Name</label>
                <p className="mt-0.5 text-[var(--color-text)]">{request.customer.name}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 p-2 rounded-lg bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Email</label>
                <p className="mt-0.5 text-[var(--color-text)]">{request.customer.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 p-2 rounded-lg bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Phone</label>
                <p className="mt-0.5 text-[var(--color-text)]">{request.customer.phone}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-[var(--color-info-bg)] text-[var(--color-info)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text)]">Description</h2>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-[var(--color-surface-hover)] rounded-lg p-4">
              <p className="text-[var(--color-text)] whitespace-pre-wrap">{request.description}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Attachments */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-[var(--color-warning-bg)] text-[var(--color-warning)]">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-text)]">Attachments</h2>
              <p className="text-xs text-[var(--color-text-muted)]">{request.attachments.length} of 5 files uploaded</p>
            </div>
          </div>
          <FileUpload
            files={uploadFiles}
            onFilesChange={setUploadFiles}
            disabled={isUploading || request.attachments.length >= 5}
            maxFiles={5 - request.attachments.length}
          />
        </CardHeader>
        <CardContent>
          {uploadError && (
            <Alert variant="destructive" className="mb-4" title="Upload Error">
              {uploadError}
            </Alert>
          )}

          {uploadFiles.length > 0 && (
            <div className="mb-4 p-4 bg-[var(--color-info-bg)] border border-[var(--color-info-border)] rounded-lg">
              <p className="text-sm font-medium text-[var(--color-info)] mb-2">Files ready to upload:</p>
              <ul className="space-y-1 text-sm text-[var(--color-info)]">
                {uploadFiles.map((file) => (
                  <li key={file.id} className="flex items-center justify-between">
                    <span>{file.name} ({formatFileSize(file.size)})</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-end">
                <Button onClick={handleFileUpload} loading={isUploading}>
                  <Upload className="w-4 h-4 mr-2" aria-hidden="true" />
                  Upload {uploadFiles.length} File{uploadFiles.length > 1 ? 's' : ''}
                </Button>
              </div>
            </div>
          )}

          {request.attachments.length === 0 && uploadFiles.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-[var(--color-border)] rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-[var(--color-text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
              </div>
              <h3 className="text-sm font-medium text-[var(--color-text)]">No attachments yet</h3>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">Upload files to add attachments to this request</p>
            </div>
          )}

          {request.attachments.length > 0 && (
            <div className="space-y-2" role="list" aria-label="Attachments">
              {request.attachments.map((attachment: Attachment) => (
                <div
                  key={attachment.fileId}
                  className="flex items-center justify-between p-4 bg-[var(--color-surface-hover)] rounded-lg border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition-colors"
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
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleDownloadAttachment(attachment)}
                      aria-label={`Download ${attachment.originalName}`}
                      className="p-2"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDeleteAttachmentId(attachment.fileId)}
                      aria-label={`Delete ${attachment.originalName}`}
                      className="p-2 text-[var(--color-error)] hover:bg-[var(--color-error-bg)]"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status History */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-[var(--color-text)]">Status History</h2>
        </CardHeader>
        <CardContent>
          {request.statusHistory.length > 0 ? (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-[var(--color-border)]" aria-hidden="true" />
              <div className="space-y-6 pl-12">
                {request.statusHistory
                  .slice()
                  .reverse()
                  .map((transition: { from: RequestStatus; to: RequestStatus; at: string; by: 'customer' | 'admin'; adminId?: string }, index: number) => {
                    const isLast = index === request.statusHistory.length - 1;
                    const fromColor = statusColors[transition.from];
                    const toColor = statusColors[transition.to];
                    return (
                      <div key={index} className="relative">
                        {/* Timeline dot */}
                        <div className="absolute -left-12 w-8 h-8 rounded-full flex items-center justify-center border-2 border-[var(--color-surface)] z-10"
                          style={{ backgroundColor: `var(--color-${toColor})` }}>
                          {statusIcons[transition.to]}
                        </div>
                        {/* Connecting line for non-last items */}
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
                            <Badge variant={fromColor} className="flex-shrink-0">
                              {getStatusLabel(transition.from)}
                            </Badge>
                            <svg className="w-4 h-4 text-[var(--color-text-muted)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                            <Badge variant={toColor} className="flex-shrink-0">
                              {getStatusLabel(transition.to)}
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
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-[var(--color-border)] rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-[var(--color-text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-sm font-medium text-[var(--color-text)]">No status history</h3>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">Status changes will appear here once the request is updated</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Edit Request</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <Input
              label="Name"
              value={editData.name || ''}
              onChange={(e) => {
                setEditData((prev: UpdateRequestInput) => ({ ...prev, name: e.target.value }));
                if (editErrors['name']) setEditErrors((prev) => ({ ...prev, name: '' }));
              }}
              error={editErrors['name']}
              disabled={isEditLoading}
            />
            <Input
              label="Email"
              type="email"
              value={editData.email || ''}
              onChange={(e) => {
                setEditData((prev: UpdateRequestInput) => ({ ...prev, email: e.target.value }));
                if (editErrors['email']) setEditErrors((prev) => ({ ...prev, email: '' }));
              }}
              error={editErrors['email']}
              disabled={isEditLoading}
            />
            <Input
              label="Phone"
              value={editData.phone || ''}
              onChange={(e) => {
                setEditData((prev: UpdateRequestInput) => ({ ...prev, phone: e.target.value }));
                if (editErrors['phone']) setEditErrors((prev) => ({ ...prev, phone: '' }));
              }}
              error={editErrors['phone']}
              disabled={isEditLoading}
            />
            <div className="w-full">
              <label htmlFor="description" className="block text-sm font-medium text-[var(--color-text-muted)] mb-1">
                Description
              </label>
              <textarea
                id="description"
                value={editData.description || ''}
                onChange={(e) => {
                  setEditData((prev: UpdateRequestInput) => ({ ...prev, description: e.target.value }));
                  if (editErrors['description']) setEditErrors((prev) => ({ ...prev, description: '' }));
                }}
                className={`
                  w-full px-3 py-2 border rounded-xl
                  bg-[var(--color-surface)] text-[var(--color-text)] placeholder-[var(--color-text-muted)]
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0
                  transition-colors duration-150
                  min-h-[120px] resize-y
                  ${editErrors['description']
                    ? 'border-[var(--color-error)] focus-visible:ring-[var(--color-error)] focus-visible:border-[var(--color-error)]'
                    : 'border-[var(--color-border)] focus-visible:ring-[var(--color-primary)] focus-visible:border-[var(--color-primary)]'
                  }
                `}
                disabled={isEditLoading}
                rows={4}
              />
              {editErrors['description'] && (
                <p className="mt-1 text-sm text-[var(--color-error)]" role="alert">{editErrors['description']}</p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setIsEditModalOpen(false)} disabled={isEditLoading}>
                Cancel
              </Button>
              <Button type="submit" loading={isEditLoading}>
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Status Change Modal */}
      <Dialog open={isStatusModalOpen} onOpenChange={(open) => {
        if (!open) {
          setIsStatusModalOpen(false);
          setNewStatus('');
        } else {
          setIsStatusModalOpen(true);
        }
      }}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Change Status</DialogTitle>
            <DialogDescription>Current status: {getStatusLabel(request.status)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <SelectWrapper
              label="New Status"
              value={newStatus}
              onValueChange={(value) => setNewStatus(value as RequestStatus | '')}
              options={statusOptions}
              placeholder="Select new status"
              disabled={isStatusLoading}
            />
            <DialogFooter>
              <Button variant="secondary" onClick={() => setIsStatusModalOpen(false)} disabled={isStatusLoading}>
                Cancel
              </Button>
              <Button variant="default" onClick={handleStatusConfirm} loading={isStatusLoading} disabled={!newStatus}>
                Change Status
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Attachment Confirmation */}
      <Dialog open={!!deleteAttachmentId} onOpenChange={() => setDeleteAttachmentId(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Delete Attachment</DialogTitle>
            <DialogDescription>Are you sure you want to delete this attachment? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleteAttachmentId(null)} disabled={isDeleteLoading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => deleteAttachmentId && handleDeleteAttachment(deleteAttachmentId)} loading={isDeleteLoading}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}