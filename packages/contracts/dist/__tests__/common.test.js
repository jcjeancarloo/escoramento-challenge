import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { StatusEnum, PaginationQuerySchema, PaginatedResponseSchema, ErrorResponseSchema, AttachmentSchema, StatusTransitionSchema, } from '../common.js';
describe('common.ts schemas', () => {
    describe('StatusEnum', () => {
        it('accepts valid status values', () => {
            expect(StatusEnum.parse('PENDING')).toBe('PENDING');
            expect(StatusEnum.parse('UNDER_REVIEW')).toBe('UNDER_REVIEW');
            expect(StatusEnum.parse('APPROVED')).toBe('APPROVED');
            expect(StatusEnum.parse('CANCELLED')).toBe('CANCELLED');
        });
        it('rejects invalid status values', () => {
            expect(() => StatusEnum.parse('INVALID')).toThrow();
            expect(() => StatusEnum.parse('pending')).toThrow();
            expect(() => StatusEnum.parse('')).toThrow();
            expect(() => StatusEnum.parse(null)).toThrow();
            expect(() => StatusEnum.parse(undefined)).toThrow();
        });
    });
    describe('PaginationQuerySchema', () => {
        it('applies defaults when page and limit are not provided', () => {
            const result = PaginationQuerySchema.parse({});
            expect(result.page).toBe(1);
            expect(result.limit).toBe(20);
            expect(result.status).toBeUndefined();
        });
        it('accepts valid page and limit', () => {
            const result = PaginationQuerySchema.parse({ page: '2', limit: '50' });
            expect(result.page).toBe(2);
            expect(result.limit).toBe(50);
        });
        it('coerces string numbers to integers', () => {
            const result = PaginationQuerySchema.parse({ page: '3', limit: '10' });
            expect(result.page).toBe(3);
            expect(result.limit).toBe(10);
        });
        it('rejects page <= 0', () => {
            expect(() => PaginationQuerySchema.parse({ page: 0 })).toThrow();
            expect(() => PaginationQuerySchema.parse({ page: -1 })).toThrow();
        });
        it('rejects limit <= 0', () => {
            expect(() => PaginationQuerySchema.parse({ limit: 0 })).toThrow();
            expect(() => PaginationQuerySchema.parse({ limit: -1 })).toThrow();
        });
        it('rejects limit > 100', () => {
            expect(() => PaginationQuerySchema.parse({ limit: 101 })).toThrow();
        });
        it('accepts valid status', () => {
            const result = PaginationQuerySchema.parse({ status: 'PENDING' });
            expect(result.status).toBe('PENDING');
        });
        it('rejects invalid status', () => {
            expect(() => PaginationQuerySchema.parse({ status: 'INVALID' })).toThrow();
        });
    });
    describe('PaginatedResponseSchema', () => {
        it('validates correct structure with item schema', () => {
            const itemSchema = z.object({ id: z.string() });
            const schema = PaginatedResponseSchema(itemSchema);
            const result = schema.parse({
                items: [{ id: '1' }, { id: '2' }],
                page: 1,
                limit: 20,
                total: 2,
                totalPages: 1,
            });
            expect(result.items).toHaveLength(2);
            expect(result.page).toBe(1);
            expect(result.limit).toBe(20);
            expect(result.total).toBe(2);
            expect(result.totalPages).toBe(1);
        });
        it('rejects missing required fields', () => {
            const itemSchema = z.object({ id: z.string() });
            const schema = PaginatedResponseSchema(itemSchema);
            expect(() => schema.parse({})).toThrow();
            expect(() => schema.parse({ items: [] })).toThrow();
        });
        it('rejects negative total or totalPages', () => {
            const itemSchema = z.object({ id: z.string() });
            const schema = PaginatedResponseSchema(itemSchema);
            expect(() => schema.parse({
                items: [],
                page: 1,
                limit: 20,
                total: -1,
                totalPages: 0,
            })).toThrow();
        });
    });
    describe('ErrorResponseSchema', () => {
        it('validates correct error structure', () => {
            const result = ErrorResponseSchema.parse({
                statusCode: 400,
                error: 'Bad Request',
                message: 'Invalid input',
                details: { field: 'email' },
            });
            expect(result.statusCode).toBe(400);
            expect(result.error).toBe('Bad Request');
            expect(result.message).toBe('Invalid input');
            expect(result.details).toEqual({ field: 'email' });
        });
        it('accepts optional details', () => {
            const result = ErrorResponseSchema.parse({
                statusCode: 500,
                error: 'Internal Server Error',
                message: 'Something went wrong',
            });
            expect(result.details).toBeUndefined();
        });
        it('rejects missing required fields', () => {
            expect(() => ErrorResponseSchema.parse({})).toThrow();
            expect(() => ErrorResponseSchema.parse({ statusCode: 400 })).toThrow();
        });
    });
    describe('AttachmentSchema', () => {
        const validAttachment = {
            fileId: '123e4567-e89b-12d3-a456-426614174000',
            originalName: 'document.pdf',
            mimeType: 'application/pdf',
            size: 1024,
            uploadedAt: '2024-01-15T10:30:00.000Z',
        };
        it('accepts valid attachment', () => {
            const result = AttachmentSchema.parse(validAttachment);
            expect(result).toEqual(validAttachment);
        });
        it('accepts all allowed mime types', () => {
            const types = ['application/pdf', 'image/png', 'image/jpeg'];
            for (const mimeType of types) {
                const result = AttachmentSchema.parse({ ...validAttachment, mimeType });
                expect(result.mimeType).toBe(mimeType);
            }
        });
        it('rejects invalid mime type', () => {
            expect(() => AttachmentSchema.parse({ ...validAttachment, mimeType: 'text/plain' })).toThrow();
            expect(() => AttachmentSchema.parse({ ...validAttachment, mimeType: 'application/msword' })).toThrow();
        });
        it('rejects invalid UUID', () => {
            expect(() => AttachmentSchema.parse({ ...validAttachment, fileId: 'invalid-uuid' })).toThrow();
        });
        it('rejects non-positive size', () => {
            expect(() => AttachmentSchema.parse({ ...validAttachment, size: 0 })).toThrow();
            expect(() => AttachmentSchema.parse({ ...validAttachment, size: -1 })).toThrow();
        });
        it('rejects invalid datetime', () => {
            expect(() => AttachmentSchema.parse({ ...validAttachment, uploadedAt: 'invalid-date' })).toThrow();
        });
        it('rejects missing required fields', () => {
            expect(() => AttachmentSchema.parse({})).toThrow();
            expect(() => AttachmentSchema.parse({ fileId: validAttachment.fileId })).toThrow();
        });
    });
    describe('StatusTransitionSchema', () => {
        const validTransition = {
            from: 'PENDING',
            to: 'UNDER_REVIEW',
            at: '2024-01-15T10:30:00.000Z',
            by: 'admin',
            adminId: 'admin-123',
        };
        it('accepts valid transition with adminId', () => {
            const result = StatusTransitionSchema.parse(validTransition);
            expect(result).toEqual(validTransition);
        });
        it('accepts valid transition without adminId', () => {
            const result = StatusTransitionSchema.parse({ ...validTransition, adminId: undefined });
            expect(result.adminId).toBeUndefined();
        });
        it('accepts customer transition without adminId', () => {
            const result = StatusTransitionSchema.parse({
                ...validTransition,
                by: 'customer',
                adminId: undefined,
            });
            expect(result.by).toBe('customer');
            expect(result.adminId).toBeUndefined();
        });
        it('rejects invalid from status', () => {
            expect(() => StatusTransitionSchema.parse({ ...validTransition, from: 'INVALID' })).toThrow();
        });
        it('rejects invalid to status', () => {
            expect(() => StatusTransitionSchema.parse({ ...validTransition, to: 'INVALID' })).toThrow();
        });
        it('rejects invalid by value', () => {
            expect(() => StatusTransitionSchema.parse({ ...validTransition, by: 'system' })).toThrow();
        });
        it('rejects invalid datetime', () => {
            expect(() => StatusTransitionSchema.parse({ ...validTransition, at: 'invalid-date' })).toThrow();
        });
        it('rejects missing required fields', () => {
            expect(() => StatusTransitionSchema.parse({})).toThrow();
        });
    });
});
