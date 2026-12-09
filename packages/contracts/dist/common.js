import { z } from 'zod';
export const StatusEnum = z.enum(['PENDING', 'UNDER_REVIEW', 'APPROVED', 'CANCELLED']);
export const PaginationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: StatusEnum.optional(),
});
export const PaginatedResponseSchema = (itemSchema) => z.object({
    items: z.array(itemSchema),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
});
export const ErrorResponseSchema = z.object({
    statusCode: z.number().int(),
    error: z.string(),
    message: z.string(),
    details: z.record(z.unknown()).optional(),
});
export const AttachmentSchema = z.object({
    fileId: z.string().uuid(),
    originalName: z.string(),
    mimeType: z.enum(['application/pdf', 'image/png', 'image/jpeg']),
    size: z.number().int().positive(),
    uploadedAt: z.string().datetime(),
});
export const StatusTransitionSchema = z.object({
    from: StatusEnum,
    to: StatusEnum,
    at: z.string().datetime(),
    by: z.enum(['customer', 'admin']),
    adminId: z.string().optional(),
});
