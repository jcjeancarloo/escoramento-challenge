import { describe, it, expect } from 'vitest';
import { TrackQuerySchema, TrackResponseSchema, } from '../tracking.js';
describe('tracking.ts schemas', () => {
    describe('TrackQuerySchema', () => {
        it('accepts valid token', () => {
            const result = TrackQuerySchema.parse({ token: 'valid-token-123' });
            expect(result.token).toBe('valid-token-123');
        });
        it('accepts token with special characters', () => {
            const result = TrackQuerySchema.parse({ token: 'token-with-dashes_and_underscores.123' });
            expect(result.token).toBe('token-with-dashes_and_underscores.123');
        });
        it('rejects empty token (min 1)', () => {
            expect(() => TrackQuerySchema.parse({ token: '' })).toThrow();
        });
        it('rejects missing token', () => {
            expect(() => TrackQuerySchema.parse({})).toThrow();
        });
        it('rejects non-string token', () => {
            expect(() => TrackQuerySchema.parse({ token: 123 })).toThrow();
            expect(() => TrackQuerySchema.parse({ token: null })).toThrow();
        });
    });
    describe('TrackResponseSchema', () => {
        const validResponse = {
            requestId: '123e4567-e89b-12d3-a456-426614174000',
            status: 'PENDING',
            createdAt: '2024-01-15T10:30:00.000Z',
            updatedAt: '2024-01-15T10:30:00.000Z',
        };
        it('accepts valid track response', () => {
            const result = TrackResponseSchema.parse(validResponse);
            expect(result).toEqual(validResponse);
        });
        it('accepts all valid status values', () => {
            const statuses = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'CANCELLED'];
            for (const status of statuses) {
                const result = TrackResponseSchema.parse({ ...validResponse, status });
                expect(result.status).toBe(status);
            }
        });
        it('rejects invalid UUID', () => {
            expect(() => TrackResponseSchema.parse({ ...validResponse, requestId: 'invalid' })).toThrow();
        });
        it('rejects invalid status', () => {
            expect(() => TrackResponseSchema.parse({ ...validResponse, status: 'INVALID' })).toThrow();
        });
        it('rejects invalid createdAt datetime', () => {
            expect(() => TrackResponseSchema.parse({ ...validResponse, createdAt: 'invalid' })).toThrow();
        });
        it('rejects invalid updatedAt datetime', () => {
            expect(() => TrackResponseSchema.parse({ ...validResponse, updatedAt: 'invalid' })).toThrow();
        });
        it('rejects missing required fields', () => {
            expect(() => TrackResponseSchema.parse({})).toThrow();
            expect(() => TrackResponseSchema.parse({ requestId: validResponse.requestId })).toThrow();
        });
    });
});
