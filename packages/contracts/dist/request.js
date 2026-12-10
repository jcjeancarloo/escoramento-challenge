import { z } from 'zod';
import { StatusEnum, AttachmentSchema, StatusTransitionSchema, PaginatedResponseSchema } from './common.js';
export const CreateRequestSchema = z.object({
    name: z.string().min(1).max(200),
    email: z.string().email(),
    phone: z.string().min(8).max(20),
    description: z.string().min(1).max(5000),
});
export const CreateRequestResponseSchema = z.object({
    requestId: z.string().uuid(),
    protocol: z.string(),
    consultationToken: z.string(),
    status: StatusEnum,
    createdAt: z.string().datetime(),
    message: z.string(),
});
export const RequestResponseSchema = z.object({
    requestId: z.string().uuid(),
    protocol: z.string(),
    status: StatusEnum,
    customer: z.object({
        name: z.string(),
        email: z.string().email(),
        phone: z.string(),
    }),
    description: z.string(),
    attachments: z.array(AttachmentSchema),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    statusHistory: z.array(StatusTransitionSchema),
});
export const RequestListItemSchema = z.object({
    requestId: z.string().uuid(),
    protocol: z.string(),
    status: StatusEnum,
    customerName: z.string(),
    customerEmail: z.string().email(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    attachmentCount: z.number().int().nonnegative(),
});
export const RequestListResponseSchema = PaginatedResponseSchema(RequestListItemSchema);
export const UpdateRequestSchema = z.object({
    name: z.string().min(1).max(200).optional(),
    email: z.string().email().optional(),
    phone: z.string().min(8).max(20).optional(),
    description: z.string().min(1).max(5000).optional(),
}).refine(data => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
});
export const StatusChangeSchema = z.object({
    status: StatusEnum,
});
export const VALID_TRANSITIONS = {
    PENDING: ['UNDER_REVIEW', 'CANCELLED'],
    UNDER_REVIEW: ['APPROVED', 'CANCELLED'],
    APPROVED: [],
    CANCELLED: [],
};
export function isValidTransition(from, to) {
    return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}
