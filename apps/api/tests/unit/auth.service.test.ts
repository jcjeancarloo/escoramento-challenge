import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AuthService } from '../../src/services/auth.service.js';
import bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    process.env['JWT_SECRET'] = 'test-secret-key-for-testing-only';
    process.env['ADMIN_EMAIL'] = 'admin@test.local';
    process.env['ADMIN_PASSWORD_HASH'] = bcrypt.hashSync('admin123', 12);
    service = new AuthService();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('validateLogin', () => {
    it('should return true for correct credentials', async () => {
      const result = await service.validateLogin('admin@test.local', 'admin123');
      expect(result).toBe(true);
    });

    it('should return false for wrong email', async () => {
      const result = await service.validateLogin('wrong@test.local', 'admin123');
      expect(result).toBe(false);
    });

    it('should return false for wrong password', async () => {
      const result = await service.validateLogin('admin@test.local', 'wrongpassword');
      expect(result).toBe(false);
    });

    it('should return false for both wrong email and password', async () => {
      const result = await service.validateLogin('wrong@test.local', 'wrongpassword');
      expect(result).toBe(false);
    });
  });

  describe('createAccessToken', () => {
    it('should create JWT with HS256 algorithm', async () => {
      const token = await service.createAccessToken('admin@test.local');
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should include sub=admin in payload', async () => {
      const token = await service.createAccessToken('admin@test.local');
      const { jwtVerify } = await import('jose');
      const secret = new TextEncoder().encode('test-secret-key-for-testing-only');
      const { payload } = await jwtVerify(token, secret);
      expect(payload.sub).toBe('admin');
      expect(payload.email).toBe('admin@test.local');
    });

    it('should expire in 15 minutes', async () => {
      const token = await service.createAccessToken('admin@test.local');
      const { jwtVerify } = await import('jose');
      const secret = new TextEncoder().encode('test-secret-key-for-testing-only');
      const { payload } = await jwtVerify(token, secret);
      const exp = payload.exp as number;
      const iat = payload.iat as number;
      expect(exp - iat).toBe(15 * 60); // 15 minutes in seconds
    });

    it('should use HS256 algorithm', async () => {
      const token = await service.createAccessToken('admin@test.local');
      const parts = token.split('.');
      const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
      expect(header.alg).toBe('HS256');
    });
  });

  describe('createRefreshToken', () => {
    it('should create JWT with HS256 algorithm', async () => {
      const token = await service.createRefreshToken('admin@test.local');
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should include sub=admin and type=refresh in payload', async () => {
      const token = await service.createRefreshToken('admin@test.local');
      const { jwtVerify } = await import('jose');
      const secret = new TextEncoder().encode('test-secret-key-for-testing-only');
      const { payload } = await jwtVerify(token, secret);
      expect(payload.sub).toBe('admin');
      expect(payload.email).toBe('admin@test.local');
      expect(payload.type).toBe('refresh');
    });

    it('should expire in 7 days', async () => {
      const token = await service.createRefreshToken('admin@test.local');
      const { jwtVerify } = await import('jose');
      const secret = new TextEncoder().encode('test-secret-key-for-testing-only');
      const { payload } = await jwtVerify(token, secret);
      const exp = payload.exp as number;
      const iat = payload.iat as number;
      expect(exp - iat).toBe(7 * 24 * 60 * 60); // 7 days in seconds
    });

    it('should use HS256 algorithm', async () => {
      const token = await service.createRefreshToken('admin@test.local');
      const parts = token.split('.');
      const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
      expect(header.alg).toBe('HS256');
    });
  });

  describe('verifyAccessToken', () => {
    it('should return payload for valid access token', async () => {
      const token = await service.createAccessToken('admin@test.local');
      const result = await service.verifyAccessToken(token);
      expect(result).toEqual({ sub: 'admin', email: 'admin@test.local' });
    });

    it('should return null for invalid token', async () => {
      const result = await service.verifyAccessToken('invalid.token.here');
      expect(result).toBeNull();
    });

    it('should return null for expired token', async () => {
      // Create a token already expired (1 second ago)
      const { SignJWT } = await import('jose');
      const secret = new TextEncoder().encode('test-secret-key-for-testing-only');
      const expiredToken = await new SignJWT({ sub: 'admin', email: 'admin@test.local' })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(Math.floor(Date.now() / 1000) - 1)
        .sign(secret);

      const result = await service.verifyAccessToken(expiredToken);
      expect(result).toBeNull();
    });

    it('should return null for malformed token', async () => {
      const result = await service.verifyAccessToken('not.a.valid.token');
      expect(result).toBeNull();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should return payload for valid refresh token', async () => {
      const token = await service.createRefreshToken('admin@test.local');
      const result = await service.verifyRefreshToken(token);
      expect(result).toEqual({ sub: 'admin', email: 'admin@test.local' });
    });

    it('should return null for access token (type !== refresh)', async () => {
      const accessToken = await service.createAccessToken('admin@test.local');
      const result = await service.verifyRefreshToken(accessToken);
      expect(result).toBeNull();
    });

    it('should return null for invalid token', async () => {
      const result = await service.verifyRefreshToken('invalid.refresh.token');
      expect(result).toBeNull();
    });

    it('should return null for expired refresh token', async () => {
      const { SignJWT } = await import('jose');
      const secret = new TextEncoder().encode('test-secret-key-for-testing-only');
      // Create token already expired (1 second ago)
      const expiredToken = await new SignJWT({ sub: 'admin', email: 'admin@test.local', type: 'refresh' })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(Math.floor(Date.now() / 1000) - 1)
        .sign(secret);

      const result = await service.verifyRefreshToken(expiredToken);
      expect(result).toBeNull();
    });

    it('should return null for token without type claim', async () => {
      const { SignJWT } = await import('jose');
      const secret = new TextEncoder().encode('test-secret-key-for-testing-only');
      const tokenWithoutType = await new SignJWT({ sub: 'admin', email: 'admin@test.local' })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('1h')
        .sign(secret);

      const result = await service.verifyRefreshToken(tokenWithoutType);
      expect(result).toBeNull();
    });
  });

  describe('getAdminEmail', () => {
    it('should return admin email from environment', () => {
      expect(service.getAdminEmail()).toBe('admin@test.local');
    });
  });

  describe('constructor with defaults', () => {
    it('should use default email when ADMIN_EMAIL not set', () => {
      delete process.env['ADMIN_EMAIL'];
      const svc = new AuthService();
      expect(svc.getAdminEmail()).toBe('admin@escoramento.local');
    });

    it('should use default password hash when ADMIN_PASSWORD_HASH not set', async () => {
      delete process.env['ADMIN_PASSWORD_HASH'];
      delete process.env['ADMIN_EMAIL'];
      const svc = new AuthService();
      // Should be able to validate with default password 'admin123'
      const result = await svc.validateLogin('admin@escoramento.local', 'admin123');
      expect(result).toBe(true);
    });
  });
});