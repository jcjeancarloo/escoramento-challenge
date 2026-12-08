import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

function getJwtSecret(): Uint8Array {
  const secret = process.env['JWT_SECRET'];
  if (!secret) {
    if (process.env['NODE_ENV'] === 'production') {
      throw new Error('JWT_SECRET environment variable is required in production');
    }
    // Development fallback only - never use in production
    return new TextEncoder().encode('dev-secret-change-in-production');
  }
  return new TextEncoder().encode(secret);
}

const JWT_SECRET = getJwtSecret();
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

export interface AdminCredentials {
  email: string;
  passwordHash: string;
}

export class AuthService {
  private credentials: AdminCredentials;

  constructor() {
    const email = process.env['ADMIN_EMAIL'] ?? 'admin@escoramento.local';
    const passwordHash = process.env['ADMIN_PASSWORD_HASH'] ?? bcrypt.hashSync('admin123', 12);
    this.credentials = { email, passwordHash };
  }

  async validateLogin(email: string, password: string): Promise<boolean> {
    if (email !== this.credentials.email) return false;
    return bcrypt.compare(password, this.credentials.passwordHash);
  }

  async createAccessToken(email: string): Promise<string> {
    return new SignJWT({ sub: 'admin', email })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(ACCESS_TOKEN_EXPIRY)
      .sign(JWT_SECRET);
  }

  async createRefreshToken(email: string): Promise<string> {
    return new SignJWT({ sub: 'admin', email, type: 'refresh' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(REFRESH_TOKEN_EXPIRY)
      .sign(JWT_SECRET);
  }

  async verifyAccessToken(token: string): Promise<{ sub: string; email: string } | null> {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      return { sub: payload.sub as string, email: payload['email'] as string };
    } catch {
      return null;
    }
  }

  async verifyRefreshToken(token: string): Promise<{ sub: string; email: string } | null> {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      if (payload['type'] !== 'refresh') return null;
      return { sub: payload.sub as string, email: payload['email'] as string };
    } catch {
      return null;
    }
  }

  getAdminEmail(): string {
    return this.credentials.email;
  }
}
