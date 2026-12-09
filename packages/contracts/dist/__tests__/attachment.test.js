import { describe, it, expect } from 'vitest';
import { UploadAttachmentResponseSchema, AttachmentListResponseSchema, SignedUrlResponseSchema, MAX_FILES_PER_REQUEST, MAX_FILE_SIZE, ALLOWED_MIME_TYPES, } from '../attachment.js';
import { AttachmentSchema } from '../common.js';
describe('attachment.ts schemas', () => {
    describe('UploadAttachmentResponseSchema', () => {
        const validResponse = {
            fileId: '123e4567-e89b-12d3-a456-426614174000',
            originalName: 'document.pdf',
            mimeType: 'application/pdf',
            size: 1024,
            uploadedAt: '2024-01-15T10:30:00.000Z',
        };
        it('accepts valid upload response', () => {
            const result = UploadAttachmentResponseSchema.parse(validResponse);
            expect(result).toEqual(validResponse);
        });
        it('accepts all allowed mime types', () => {
            const types = ['application/pdf', 'image/png', 'image/jpeg'];
            for (const mimeType of types) {
                const result = UploadAttachmentResponseSchema.parse({ ...validResponse, mimeType });
                expect(result.mimeType).toBe(mimeType);
            }
        });
        it('rejects invalid mime type', () => {
            expect(() => UploadAttachmentResponseSchema.parse({ ...validResponse, mimeType: 'text/plain' })).toThrow();
        });
        it('rejects invalid UUID', () => {
            expect(() => UploadAttachmentResponseSchema.parse({ ...validResponse, fileId: 'invalid' })).toThrow();
        });
        it('rejects non-positive size', () => {
            expect(() => UploadAttachmentResponseSchema.parse({ ...validResponse, size: 0 })).toThrow();
            expect(() => UploadAttachmentResponseSchema.parse({ ...validResponse, size: -1 })).toThrow();
        });
        it('rejects invalid datetime', () => {
            expect(() => UploadAttachmentResponseSchema.parse({ ...validResponse, uploadedAt: 'invalid' })).toThrow();
        });
    });
    describe('AttachmentListResponseSchema', () => {
        const validAttachment = AttachmentSchema.parse({
            fileId: '123e4567-e89b-12d3-a456-426614174000',
            originalName: 'document.pdf',
            mimeType: 'application/pdf',
            size: 1024,
            uploadedAt: '2024-01-15T10:30:00.000Z',
        });
        it('accepts array of attachments', () => {
            const result = AttachmentListResponseSchema.parse([validAttachment]);
            expect(result).toHaveLength(1);
            expect(result[0]).toEqual(validAttachment);
        });
        it('accepts empty array', () => {
            const result = AttachmentListResponseSchema.parse([]);
            expect(result).toHaveLength(0);
        });
        it('accepts multiple attachments', () => {
            const attachment2 = AttachmentSchema.parse({
                fileId: '123e4567-e89b-12d3-a456-426614174001',
                originalName: 'image.png',
                mimeType: 'image/png',
                size: 2048,
                uploadedAt: '2024-01-15T11:00:00.000Z',
            });
            const result = AttachmentListResponseSchema.parse([validAttachment, attachment2]);
            expect(result).toHaveLength(2);
        });
        it('rejects invalid attachment in array', () => {
            expect(() => AttachmentListResponseSchema.parse([{ ...validAttachment, mimeType: 'text/plain' }])).toThrow();
        });
    });
    describe('SignedUrlResponseSchema', () => {
        const validResponse = {
            url: 'https://storage.example.com/signed-url?token=abc123',
            expiresIn: 3600,
        };
        it('accepts valid signed URL response', () => {
            const result = SignedUrlResponseSchema.parse(validResponse);
            expect(result).toEqual(validResponse);
        });
        it('rejects invalid URL', () => {
            expect(() => SignedUrlResponseSchema.parse({ ...validResponse, url: 'not-a-url' })).toThrow();
            expect(() => SignedUrlResponseSchema.parse({ ...validResponse, url: 'just-text' })).toThrow();
            expect(() => SignedUrlResponseSchema.parse({ ...validResponse, url: 'http://' })).toThrow();
        });
        it('rejects non-positive expiresIn', () => {
            expect(() => SignedUrlResponseSchema.parse({ ...validResponse, expiresIn: 0 })).toThrow();
            expect(() => SignedUrlResponseSchema.parse({ ...validResponse, expiresIn: -1 })).toThrow();
        });
        it('rejects non-integer expiresIn', () => {
            expect(() => SignedUrlResponseSchema.parse({ ...validResponse, expiresIn: 3600.5 })).toThrow();
        });
        it('rejects missing required fields', () => {
            expect(() => SignedUrlResponseSchema.parse({})).toThrow();
            expect(() => SignedUrlResponseSchema.parse({ url: validResponse.url })).toThrow();
        });
    });
    describe('Constants', () => {
        it('MAX_FILES_PER_REQUEST equals 5', () => {
            expect(MAX_FILES_PER_REQUEST).toBe(5);
        });
        it('MAX_FILE_SIZE equals 10MB (10 * 1024 * 1024)', () => {
            expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
            expect(MAX_FILE_SIZE).toBe(10485760);
        });
        it('ALLOWED_MIME_TYPES contains exactly 3 types', () => {
            expect(ALLOWED_MIME_TYPES).toHaveLength(3);
            expect(ALLOWED_MIME_TYPES).toEqual(['application/pdf', 'image/png', 'image/jpeg']);
        });
        it('ALLOWED_MIME_TYPES is readonly (as const)', () => {
            // TypeScript enforces readonly at compile time
            // At runtime, we just verify the values
            expect(ALLOWED_MIME_TYPES[0]).toBe('application/pdf');
            expect(ALLOWED_MIME_TYPES[1]).toBe('image/png');
            expect(ALLOWED_MIME_TYPES[2]).toBe('image/jpeg');
        });
    });
});
