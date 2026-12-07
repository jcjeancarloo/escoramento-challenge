import { z } from 'zod';
import { AttachmentSchema } from './common.js';

export const UploadAttachmentResponseSchema = z.object({
  fileId: z.string().uuid(),
  originalName: z.string(),
  mimeType: z.enum(['application/pdf', 'image/png', 'image/jpeg']),
  size: z.number().int().positive(),
  uploadedAt: z.string().datetime(),
});

export type UploadAttachmentResponse = z.infer<typeof UploadAttachmentResponseSchema>;

export const AttachmentListResponseSchema = z.array(AttachmentSchema);

export type AttachmentListResponse = z.infer<typeof AttachmentListResponseSchema>;

export const SignedUrlResponseSchema = z.object({
  url: z.string().url(),
  expiresIn: z.number().int().positive(),
});

export type SignedUrlResponse = z.infer<typeof SignedUrlResponseSchema>;

export const MAX_FILES_PER_REQUEST = 5;
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'] as const;
