import { z } from 'zod';

export const AdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type AdminLoginInput = z.infer<typeof AdminLoginSchema>;

export const TokenResponseSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number().int().positive(),
  tokenType: z.literal('Bearer'),
});

export type TokenResponse = z.infer<typeof TokenResponseSchema>;

export const JWTPayloadSchema = z.object({
  sub: z.literal('admin'),
  email: z.string().email(),
  iat: z.number().int(),
  exp: z.number().int(),
});

export type JWTPayload = z.infer<typeof JWTPayloadSchema>;
