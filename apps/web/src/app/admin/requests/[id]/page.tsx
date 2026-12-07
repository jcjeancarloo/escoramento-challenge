'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import {
  RequestResponse,
  RequestStatus,
  UpdateRequestInput,
  Attachment,
  UploadAttachmentResponse,
} from '@/lib/validation';
import { validateUpdateRequest, validateStatusChange } from '@/lib/validation';
import { getStatusLabel, getStatusColor, getValidTransitions, isValidTransition } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/Card';
import { Modal, ConfirmModal } from '@/components/ui/Modal';
import { FileUpload } from '@/components/ui/FileUpload';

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
        newErrors[key] = errors[key]?.[0] || '';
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
        <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-2 16H8v-2h4v2zm0-4H8v-2h4v2zm0-4H8V8h4v2z" />
        </svg>
      );
    }
    return (
      <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
      </svg>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" aria-label="Loading" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold text-gray-900">Error</h1>
        <p className="mt-2 text-gray-600">{error || 'Request not found'}</p>
        <Button variant="secondary" className="mt-4" onClick={() => router.push('/admin/requests')}>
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Request Details</h1>
          <p className="text-sm text-gray-500 mt-1">ID: {request.requestId}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => router.push('/admin/requests')}>
            Back to List
          </Button>
          <Button onClick={openEditModal}>Edit Request</Button>
          {validTransitions.length > 0 && (
            <Button variant="primary" onClick={openStatusModal}>
              Change Status
            </Button>
          )}
        </div>
      </div>

      {/* Status Banner */}
      <Card>
        <CardContent className="py-4 px-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-500">Current Status:</span>
              <span className={`ml-2 inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(request.status)}`}>
                {getStatusLabel(request.status)}
              </span>
            </div>
            <div className="text-sm text-gray-500">
              Created: {new Date(request.createdAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
              {' | '}
              Updated: {new Date(request.updatedAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Customer Info */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-gray-900">Customer Information</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Name</label>
              <p className="mt-1 text-gray-900">{request.customer.name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Email</label>
              <p className="mt-1 text-gray-900">{request.customer.email}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Phone</label>
              <p className="mt-1 text-gray-900">{request.customer.phone}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-gray-900">Description</h2>
          </CardHeader>
          <CardContent>
            <p className="text-gray-900 whitespace-pre-wrap">{request.description}</p>
          </CardContent>
        </Card>
      </div>

      {/* Attachments */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-lg font-semibold text-gray-900">Attachments</h2>
          <FileUpload
            files={uploadFiles}
            onFilesChange={setUploadFiles}
            disabled={isUploading}
            maxFiles={5 - request.attachments.length}
          />
        </CardHeader>
        <CardContent>
          {uploadError && (
            <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg" role="alert">
              {uploadError}
            </div>
          )}

          {uploadFiles.length > 0 && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-800 mb-2">Files ready to upload:</p>
              <ul className="space-y-1 text-sm text-blue-700">
                {uploadFiles.map((file) => (
                  <li key={file.id} className="flex items-center justify-between">
                    <span>{file.name} ({formatFileSize(file.size)})</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-end">
                <Button onClick={handleFileUpload} isLoading={isUploading}>
                  Upload {uploadFiles.length} File{uploadFiles.length > 1 ? 's' : ''}
                </Button>
              </div>
            </div>
          )}

          {request.attachments.length === 0 && uploadFiles.length === 0 && (
            <p className="text-center text-gray-500 py-8">No attachments yet.</p>
          )}

          {request.attachments.length > 0 && (
            <div className="space-y-3" role="list" aria-label="Attachments">
              {request.attachments.map((attachment: Attachment) => (
                <div
                  key={attachment.fileId}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
                  role="listitem"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="flex-shrink-0">{getFileIcon(attachment.mimeType)}</div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate" title={attachment.originalName}>
                        {attachment.originalName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(attachment.size)} ·{' '}
                        {new Date(attachment.uploadedAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleDownloadAttachment(attachment)}
                      aria-label={`Download ${attachment.originalName}`}
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Download
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteAttachmentId(attachment.fileId)}
                      aria-label={`Delete ${attachment.originalName}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status History */}
      {request.statusHistory.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-gray-900">Status History</h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {request.statusHistory
                .slice()
                .reverse()
                .map((transition: { from: RequestStatus; to: RequestStatus; at: string; by: 'customer' | 'admin'; adminId?: string }, index: number) => (
                  <div key={index} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-xs font-medium text-blue-600">{request.statusHistory.length - index}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full mr-2 ${getStatusColor(transition.from)}`}>
                          {getStatusLabel(transition.from)}
                        </span>
                        <svg className="w-4 h-4 inline mx-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                        <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(transition.to)}`}>
                          {getStatusLabel(transition.to)}
                        </span>
                      </p>
                      <p className="text-xs text-gray-500">
                        By {transition.by === 'admin' ? 'Admin' : 'Customer'}{' '}
                        {transition.adminId ? `(${transition.adminId.slice(0, 8)}...)` : ''} ·
                        {new Date(transition.at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Request"
        size="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Name"
            value={editData.name || ''}
            onChange={(e) => {
              setEditData((prev) => ({ ...prev, name: e.target.value }));
              if (editErrors.name) setEditErrors((prev) => ({ ...prev, name: '' }));
            }}
            error={editErrors.name}
            disabled={isEditLoading}
          />
          <Input
            label="Email"
            type="email"
            value={editData.email || ''}
            onChange={(e) => {
              setEditData((prev) => ({ ...prev, email: e.target.value }));
              if (editErrors.email) setEditErrors((prev) => ({ ...prev, email: '' }));
            }}
            error={editErrors.email}
            disabled={isEditLoading}
          />
          <Input
            label="Phone"
            value={editData.phone || ''}
            onChange={(e) => {
              setEditData((prev) => ({ ...prev, phone: e.target.value }));
              if (editErrors.phone) setEditErrors((prev) => ({ ...prev, phone: '' }));
            }}
            error={editErrors.phone}
            disabled={isEditLoading}
          />
          <div className="w-full">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              value={editData.description || ''}
              onChange={(e) => {
                setEditData((prev) => ({ ...prev, description: e.target.value }));
                if (editErrors.description) setEditErrors((prev) => ({ ...prev, description: '' }));
              }}
              className={`
                w-full px-3 py-2 border rounded-lg text-gray-900 placeholder-gray-400
                focus:outline-none focus:ring-2 focus:ring-offset-0
                transition-colors
                min-h-[120px] resize-y
                ${editErrors.description
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                }
              `}
              disabled={isEditLoading}
              rows={4}
            />
            {editErrors.description && (
              <p className="mt-1 text-sm text-red-600" role="alert">{editErrors.description}</p>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button type="button" variant="secondary" onClick={() => setIsEditModalOpen(false)} disabled={isEditLoading}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isEditLoading}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Status Change Modal */}
      <Modal
        isOpen={isStatusModalOpen}
        onClose={() => {
          setIsStatusModalOpen(false);
          setNewStatus('');
        }}
        title="Change Status"
        description={request ? `Current status: ${getStatusLabel(request.status)}` : undefined}
      >
        <div className="space-y-4">
          <Select
            label="New Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as RequestStatus | '')}
            options={statusOptions}
            placeholder="Select new status"
            disabled={isStatusLoading}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button variant="secondary" onClick={() => setIsStatusModalOpen(false)} disabled={isStatusLoading}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleStatusConfirm} isLoading={isStatusLoading} disabled={!newStatus}>
              Change Status
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Attachment Confirmation */}
      <ConfirmModal
        isOpen={!!deleteAttachmentId}
        onClose={() => setDeleteAttachmentId(null)}
        onConfirm={() => deleteAttachmentId && handleDeleteAttachment(deleteAttachmentId)}
        title="Delete Attachment"
        message="Are you sure you want to delete this attachment? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleteLoading}
      />
    </div>
  );
}