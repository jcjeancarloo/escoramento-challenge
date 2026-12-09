import { describe, it, expect } from 'vitest';
import { AdminLoginSchema, TokenResponseSchema, JWTPayloadSchema, } from '../auth.js';
describe('auth.ts schemas', () => {
    describe('AdminLoginSchema', () => {
        it('accepts valid email and password', () => {
            const result = AdminLoginSchema.parse({
                email: 'admin@example.com',
                password: 'secret123',
            });
            expect(result.email).toBe('admin@example.com');
            expect(result.password).toBe('secret123');
        });
        it('accepts email with subdomain', () => {
            const result = AdminLoginSchema.parse({
                email: 'admin@sub.example.com',
                password: 'secret',
            });
            expect(result.email).toBe('admin@sub.example.com');
        });
        it('rejects invalid email format', () => {
            expect(() => AdminLoginSchema.parse({ email: 'invalid', password: 'secret' })).toThrow();
            expect(() => AdminLoginSchema.parse({ email: 'test@', password: 'secret' })).toThrow();
            expect(() => AdminLoginSchema.parse({ email: '@example.com', password: 'secret' })).toThrow();
            expect(() => AdminLoginSchema.parse({ email: 'test.example.com', password: 'secret' })).toThrow();
        });
        it('rejects empty password (min 1)', () => {
            expect(() => AdminLoginSchema.parse({ email: 'admin@example.com', password: '' })).toThrow();
        });
        it('rejects missing email', () => {
            expect(() => AdminLoginSchema.parse({ password: 'secret' })).toThrow();
        });
        it('rejects missing password', () => {
            expect(() => AdminLoginSchema.parse({ email: 'admin@example.com' })).toThrow();
        });
        it('rejects empty object', () => {
            expect(() => AdminLoginSchema.parse({})).toThrow();
        });
    });
    describe('TokenResponseSchema', () => {
        const validResponse = {
            accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
            expiresIn: 3600,
            tokenType: 'Bearer',
        };
        it('accepts valid token response', () => {
            const result = TokenResponseSchema.parse(validResponse);
            expect(result).toEqual(validResponse);
        });
        it('requires tokenType to be exactly "Bearer"', () => {
            expect(() => TokenResponseSchema.parse({ ...validResponse, tokenType: 'bearer' })).toThrow();
            expect(() => TokenResponseSchema.parse({ ...validResponse, tokenType: 'Token' })).toThrow();
            expect(() => TokenResponseSchema.parse({ ...validResponse, tokenType: '' })).toThrow();
        });
        it('rejects non-positive expiresIn', () => {
            expect(() => TokenResponseSchema.parse({ ...validResponse, expiresIn: 0 })).toThrow();
            expect(() => TokenResponseSchema.parse({ ...validResponse, expiresIn: -1 })).toThrow();
        });
        it('rejects non-integer expiresIn', () => {
            expect(() => TokenResponseSchema.parse({ ...validResponse, expiresIn: 3600.5 })).toThrow();
        });
        it('rejects missing required fields', () => {
            expect(() => TokenResponseSchema.parse({})).toThrow();
            expect(() => TokenResponseSchema.parse({ accessToken: 'token' })).toThrow();
        });
    });
    describe('JWTPayloadSchema', () => {
        const validPayload = {
            sub: 'admin',
            email: 'admin@example.com',
            iat: 1705312800,
            exp: 1705399200,
        };
        it('accepts valid JWT payload', () => {
            const result = JWTPayloadSchema.parse(validPayload);
            expect(result).toEqual(validPayload);
        });
        it('requires sub to be exactly "admin"', () => {
            expect(() => JWTPayloadSchema.parse({ ...validPayload, sub: 'user' })).toThrow();
            expect(() => JWTPayloadSchema.parse({ ...validPayload, sub: 'ADMIN' })).toThrow();
            expect(() => JWTPayloadSchema.parse({ ...validPayload, sub: '' })).toThrow();
        });
        it('rejects invalid email', () => {
            expect(() => JWTPayloadSchema.parse({ ...validPayload, email: 'invalid' })).toThrow();
        });
        it('rejects non-integer iat', () => {
            expect(() => JWTPayloadSchema.parse({ ...validPayload, iat: 1705312800.5 })).toThrow();
        });
        it('rejects non-integer exp', () => {
            expect(() => JWTPayloadSchema.parse({ ...validPayload, exp: 1705399200.5 })).toThrow();
        });
        it('rejects missing required fields', () => {
            expect(() => JWTPayloadSchema.parse({})).toThrow();
            expect(() => JWTPayloadSchema.parse({ sub: 'admin', email: 'admin@example.com' })).toThrow();
        });
    });
});
