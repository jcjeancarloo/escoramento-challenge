import { z } from 'zod';
import {
  CreateRequestSchema,
  CreateRequestResponseSchema,
  TrackQuerySchema,
  TrackResponseSchema,
  UpdateRequestSchema,
  StatusChangeSchema,
  AdminLoginSchema,
  PaginationQuerySchema,
  RequestListResponseSchema,
  RequestListItemSchema,
  RequestResponseSchema,
  UploadAttachmentResponseSchema,
  type CreateRequestInput,
  type CreateRequestResponse,
  type TrackQuery,
  type TrackResponse,
  type UpdateRequestInput,
  type StatusChangeInput,
  type AdminLoginInput,
  type PaginationQuery,
  type RequestStatus,
  type RequestListResponse,
  type RequestListItem,
  type RequestResponse,
  type UploadAttachmentResponse,
  VALID_TRANSITIONS,
  isValidTransition,
  AttachmentSchema,
  type Attachment,
} from '@escoramento/contracts';

// Re-export types from contracts
export type {
  CreateRequestInput,
  CreateRequestResponse,
  TrackQuery,
  TrackResponse,
  UpdateRequestInput,
  StatusChangeInput,
  AdminLoginInput,
  PaginationQuery,
  RequestStatus,
  RequestListResponse,
  RequestListItem,
  RequestResponse,
  UploadAttachmentResponse,
  Attachment,
};

// Re-export contracts validation schemas
export const createRequestSchema = CreateRequestSchema;
export const trackQuerySchema = TrackQuerySchema;
export const updateRequestSchema = UpdateRequestSchema;
export const statusChangeSchema = StatusChangeSchema;
export const adminLoginSchema = AdminLoginSchema;
export const paginationQuerySchema = PaginationQuerySchema;

// Form validation helpers
export function validateCreateRequest(data: unknown) {
  return createRequestSchema.safeParse(data);
}

export function validateTrackQuery(data: unknown) {
  return trackQuerySchema.safeParse(data);
}

export function validateUpdateRequest(data: unknown) {
  return updateRequestSchema.safeParse(data);
}

export function validateStatusChange(data: unknown) {
  return statusChangeSchema.safeParse(data);
}

export function validateAdminLogin(data: unknown) {
  return adminLoginSchema.safeParse(data);
}

export function validatePaginationQuery(data: unknown) {
  return paginationQuerySchema.safeParse(data);
}

// Status transition helpers
export { VALID_TRANSITIONS, isValidTransition };

export function getValidTransitions(currentStatus: RequestStatus): RequestStatus[] {
  return (VALID_TRANSITIONS[currentStatus] ?? []) as RequestStatus[];
}

export function getStatusLabel(status: RequestStatus): string {
  const labels: Record<RequestStatus, string> = {
    PENDING: 'Pendente',
    UNDER_REVIEW: 'Em Análise',
    APPROVED: 'Aprovado',
    CANCELLED: 'Cancelado',
  };
  return labels[status] ?? status;
}

export function getStatusColor(status: RequestStatus): string {
  const colors: Record<RequestStatus, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    UNDER_REVIEW: 'bg-blue-100 text-blue-800',
    APPROVED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
  };
  return colors[status] ?? 'bg-gray-100 text-gray-800';
}

// File validation constants
export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_FILES = 5;

export interface FileWithPreview extends File {
  preview?: string;
  id: string;
}

export function validateFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_MIME_TYPES.includes(file.type as typeof ALLOWED_MIME_TYPES[number])) {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'unknown';
    return { valid: false, error: `Tipo '${ext}' não permitido. Use PDF, PNG ou JPEG.` };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `Arquivo '${file.name}' excede 10MB.` };
  }
  return { valid: true };
}

export function validateFiles(files: FileList | File[]): { valid: boolean; errors: string[] } {
  const fileArray = Array.from(files);
  const errors: string[] = [];

  if (fileArray.length > MAX_FILES) {
    errors.push(`Máximo de ${MAX_FILES} arquivos permitidos.`);
  }

  fileArray.forEach((file, index) => {
    const validation = validateFile(file);
    if (!validation.valid && validation.error) {
      errors.push(`Arquivo ${index + 1} (${file.name}): ${validation.error}`);
    }
  });

  return { valid: errors.length === 0, errors };
}