import { describe, it, expect } from 'vitest';
import { CreateRequestSchema, CreateRequestResponseSchema, RequestResponseSchema, RequestListItemSchema, RequestListResponseSchema, UpdateRequestSchema, StatusChangeSchema, VALID_TRANSITIONS, isValidTransition, } from '../request.js';
import { AttachmentSchema } from '../common.js';
describe('request.ts schemas', () => {
    describe('CreateRequestSchema', () => {
        const validInput = {
            name: 'John Doe',
            email: 'john@example.com',
            phone: '11999999999',
            description: 'Need consultation for project',
        };
        it('accepts valid input', () => {
            const result = CreateRequestSchema.parse(validInput);
            expect(result).toEqual(validInput);
        });
        it('rejects empty name', () => {
            expect(() => CreateRequestSchema.parse({ ...validInput, name: '' })).toThrow();
        });
        it('rejects name > 200 characters', () => {
            expect(() => CreateRequestSchema.parse({ ...validInput, name: 'a'.repeat(201) })).toThrow();
        });
        it('rejects invalid email format', () => {
            expect(() => CreateRequestSchema.parse({ ...validInput, email: 'invalid' })).toThrow();
            expect(() => CreateRequestSchema.parse({ ...validInput, email: 'test@' })).toThrow();
            expect(() => CreateRequestSchema.parse({ ...validInput, email: '@example.com' })).toThrow();
        });
        it('rejects phone < 8 characters', () => {
            expect(() => CreateRequestSchema.parse({ ...validInput, phone: '1234567' })).toThrow();
        });
        it('rejects phone > 20 characters', () => {
            expect(() => CreateRequestSchema.parse({ ...validInput, phone: '1'.repeat(21) })).toThrow();
        });
        it('rejects empty description', () => {
            expect(() => CreateRequestSchema.parse({ ...validInput, description: '' })).toThrow();
        });
        it('rejects description > 5000 characters', () => {
            expect(() => CreateRequestSchema.parse({ ...validInput, description: 'a'.repeat(5001) })).toThrow();
        });
        it('rejects missing required fields', () => {
            expect(() => CreateRequestSchema.parse({})).toThrow();
            expect(() => CreateRequestSchema.parse({ name: 'John' })).toThrow();
        });
    });
    describe('CreateRequestResponseSchema', () => {
        const validResponse = {
            requestId: '123e4567-e89b-12d3-a456-426614174000',
            consultationToken: 'token-abc123',
            status: 'PENDING',
            createdAt: '2024-01-15T10:30:00.000Z',
            message: 'Request created successfully',
        };
        it('accepts valid response', () => {
            const result = CreateRequestResponseSchema.parse(validResponse);
            expect(result).toEqual(validResponse);
        });
        it('rejects invalid UUID', () => {
            expect(() => CreateRequestResponseSchema.parse({ ...validResponse, requestId: 'invalid' })).toThrow();
        });
        it('rejects invalid status', () => {
            expect(() => CreateRequestResponseSchema.parse({ ...validResponse, status: 'INVALID' })).toThrow();
        });
        it('rejects invalid datetime', () => {
            expect(() => CreateRequestResponseSchema.parse({ ...validResponse, createdAt: 'invalid' })).toThrow();
        });
    });
    describe('RequestResponseSchema', () => {
        const validResponse = {
            requestId: '123e4567-e89b-12d3-a456-426614174000',
            status: 'APPROVED',
            customer: {
                name: 'John Doe',
                email: 'john@example.com',
                phone: '11999999999',
            },
            description: 'Need consultation for project',
            attachments: [],
            createdAt: '2024-01-15T10:30:00.000Z',
            updatedAt: '2024-01-16T14:00:00.000Z',
            statusHistory: [
                {
                    from: 'PENDING',
                    to: 'UNDER_REVIEW',
                    at: '2024-01-15T11:00:00.000Z',
                    by: 'admin',
                    adminId: 'admin-1',
                },
                {
                    from: 'UNDER_REVIEW',
                    to: 'APPROVED',
                    at: '2024-01-16T14:00:00.000Z',
                    by: 'admin',
                    adminId: 'admin-1',
                },
            ],
        };
        it('accepts valid response with full structure', () => {
            const result = RequestResponseSchema.parse(validResponse);
            expect(result).toEqual(validResponse);
        });
        it('accepts response with attachments', () => {
            const attachment = AttachmentSchema.parse({
                fileId: '123e4567-e89b-12d3-a456-426614174001',
                originalName: 'doc.pdf',
                mimeType: 'application/pdf',
                size: 1024,
                uploadedAt: '2024-01-15T10:30:00.000Z',
            });
            const result = RequestResponseSchema.parse({
                ...validResponse,
                attachments: [attachment],
            });
            expect(result.attachments).toHaveLength(1);
        });
        it('rejects invalid customer email', () => {
            expect(() => RequestResponseSchema.parse({
                ...validResponse,
                customer: { ...validResponse.customer, email: 'invalid' },
            })).toThrow();
        });
        it('rejects invalid status in statusHistory', () => {
            expect(() => RequestResponseSchema.parse({
                ...validResponse,
                statusHistory: [{
                        from: 'PENDING',
                        to: 'INVALID',
                        at: '2024-01-15T11:00:00.000Z',
                        by: 'admin',
                    }],
            })).toThrow();
        });
    });
    describe('RequestListItemSchema', () => {
        const validItem = {
            requestId: '123e4567-e89b-12d3-a456-426614174000',
            status: 'PENDING',
            customerName: 'John Doe',
            customerEmail: 'john@example.com',
            createdAt: '2024-01-15T10:30:00.000Z',
            updatedAt: '2024-01-15T10:30:00.000Z',
            attachmentCount: 2,
        };
        it('accepts valid list item', () => {
            const result = RequestListItemSchema.parse(validItem);
            expect(result).toEqual(validItem);
        });
        it('rejects invalid customer email', () => {
            expect(() => RequestListItemSchema.parse({ ...validItem, customerEmail: 'invalid' })).toThrow();
        });
        it('rejects negative attachmentCount', () => {
            expect(() => RequestListItemSchema.parse({ ...validItem, attachmentCount: -1 })).toThrow();
        });
        it('rejects non-integer attachmentCount', () => {
            expect(() => RequestListItemSchema.parse({ ...validItem, attachmentCount: 1.5 })).toThrow();
        });
    });
    describe('RequestListResponseSchema', () => {
        const validResponse = {
            items: [
                {
                    requestId: '123e4567-e89b-12d3-a456-426614174000',
                    status: 'PENDING',
                    customerName: 'John Doe',
                    customerEmail: 'john@example.com',
                    createdAt: '2024-01-15T10:30:00.000Z',
                    updatedAt: '2024-01-15T10:30:00.000Z',
                    attachmentCount: 2,
                },
            ],
            page: 1,
            limit: 20,
            total: 1,
            totalPages: 1,
        };
        it('accepts valid paginated response', () => {
            const result = RequestListResponseSchema.parse(validResponse);
            expect(result).toEqual(validResponse);
        });
        it('rejects invalid item in items array', () => {
            expect(() => RequestListResponseSchema.parse({
                ...validResponse,
                items: [{ ...validResponse.items[0], customerEmail: 'invalid' }],
            })).toThrow();
        });
    });
    describe('UpdateRequestSchema', () => {
        it('accepts partial update with name', () => {
            const result = UpdateRequestSchema.parse({ name: 'Jane Doe' });
            expect(result.name).toBe('Jane Doe');
        });
        it('accepts partial update with email', () => {
            const result = UpdateRequestSchema.parse({ email: 'jane@example.com' });
            expect(result.email).toBe('jane@example.com');
        });
        it('accepts partial update with phone', () => {
            const result = UpdateRequestSchema.parse({ phone: '11888888888' });
            expect(result.phone).toBe('11888888888');
        });
        it('accepts partial update with description', () => {
            const result = UpdateRequestSchema.parse({ description: 'Updated description' });
            expect(result.description).toBe('Updated description');
        });
        it('accepts multiple fields', () => {
            const result = UpdateRequestSchema.parse({ name: 'Jane', email: 'jane@example.com' });
            expect(result.name).toBe('Jane');
            expect(result.email).toBe('jane@example.com');
        });
        it('rejects empty object (refine: at least one field)', () => {
            expect(() => UpdateRequestSchema.parse({})).toThrow('At least one field must be provided');
        });
        it('rejects invalid email format', () => {
            expect(() => UpdateRequestSchema.parse({ email: 'invalid' })).toThrow();
        });
        it('rejects name > 200 characters', () => {
            expect(() => UpdateRequestSchema.parse({ name: 'a'.repeat(201) })).toThrow();
        });
        it('rejects phone < 8 characters', () => {
            expect(() => UpdateRequestSchema.parse({ phone: '123' })).toThrow();
        });
        it('rejects description > 5000 characters', () => {
            expect(() => UpdateRequestSchema.parse({ description: 'a'.repeat(5001) })).toThrow();
        });
    });
    describe('StatusChangeSchema', () => {
        it('accepts valid status values', () => {
            expect(StatusChangeSchema.parse({ status: 'PENDING' })).toEqual({ status: 'PENDING' });
            expect(StatusChangeSchema.parse({ status: 'UNDER_REVIEW' })).toEqual({ status: 'UNDER_REVIEW' });
            expect(StatusChangeSchema.parse({ status: 'APPROVED' })).toEqual({ status: 'APPROVED' });
            expect(StatusChangeSchema.parse({ status: 'CANCELLED' })).toEqual({ status: 'CANCELLED' });
        });
        it('rejects invalid status', () => {
            expect(() => StatusChangeSchema.parse({ status: 'INVALID' })).toThrow();
        });
        it('rejects missing status', () => {
            expect(() => StatusChangeSchema.parse({})).toThrow();
        });
    });
    describe('VALID_TRANSITIONS', () => {
        it('contains all expected transitions', () => {
            expect(VALID_TRANSITIONS).toEqual({
                PENDING: ['UNDER_REVIEW', 'CANCELLED'],
                UNDER_REVIEW: ['APPROVED', 'CANCELLED'],
                APPROVED: [],
                CANCELLED: [],
            });
        });
        it('has exactly 4 source statuses', () => {
            expect(Object.keys(VALID_TRANSITIONS)).toHaveLength(4);
        });
    });
    describe('isValidTransition', () => {
        it('returns true for allowed transitions from PENDING', () => {
            expect(isValidTransition('PENDING', 'UNDER_REVIEW')).toBe(true);
            expect(isValidTransition('PENDING', 'CANCELLED')).toBe(true);
        });
        it('returns true for allowed transitions from UNDER_REVIEW', () => {
            expect(isValidTransition('UNDER_REVIEW', 'APPROVED')).toBe(true);
            expect(isValidTransition('UNDER_REVIEW', 'CANCELLED')).toBe(true);
        });
        it('returns false for disallowed transitions from PENDING', () => {
            expect(isValidTransition('PENDING', 'APPROVED')).toBe(false);
            expect(isValidTransition('PENDING', 'PENDING')).toBe(false);
        });
        it('returns false for disallowed transitions from UNDER_REVIEW', () => {
            expect(isValidTransition('UNDER_REVIEW', 'PENDING')).toBe(false);
            expect(isValidTransition('UNDER_REVIEW', 'UNDER_REVIEW')).toBe(false);
        });
        it('returns false for transitions from terminal status APPROVED', () => {
            expect(isValidTransition('APPROVED', 'PENDING')).toBe(false);
            expect(isValidTransition('APPROVED', 'UNDER_REVIEW')).toBe(false);
            expect(isValidTransition('APPROVED', 'CANCELLED')).toBe(false);
            expect(isValidTransition('APPROVED', 'APPROVED')).toBe(false);
        });
        it('returns false for transitions from terminal status CANCELLED', () => {
            expect(isValidTransition('CANCELLED', 'PENDING')).toBe(false);
            expect(isValidTransition('CANCELLED', 'UNDER_REVIEW')).toBe(false);
            expect(isValidTransition('CANCELLED', 'APPROVED')).toBe(false);
            expect(isValidTransition('CANCELLED', 'CANCELLED')).toBe(false);
        });
        it('returns false for unknown source status', () => {
            expect(isValidTransition('UNKNOWN', 'PENDING')).toBe(false);
            expect(isValidTransition('', 'PENDING')).toBe(false);
        });
    });
});
