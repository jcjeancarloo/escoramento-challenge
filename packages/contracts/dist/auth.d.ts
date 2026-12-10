import { z } from 'zod';
export declare const AdminLoginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export type AdminLoginInput = z.infer<typeof AdminLoginSchema>;
export declare const TokenResponseSchema: z.ZodObject<{
    accessToken: z.ZodString;
    expiresIn: z.ZodNumber;
    tokenType: z.ZodLiteral<"Bearer">;
}, "strip", z.ZodTypeAny, {
    expiresIn: number;
    accessToken: string;
    tokenType: "Bearer";
}, {
    expiresIn: number;
    accessToken: string;
    tokenType: "Bearer";
}>;
export type TokenResponse = z.infer<typeof TokenResponseSchema>;
export declare const JWTPayloadSchema: z.ZodObject<{
    sub: z.ZodLiteral<"admin">;
    email: z.ZodString;
    iat: z.ZodNumber;
    exp: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    email: string;
    sub: "admin";
    iat: number;
    exp: number;
}, {
    email: string;
    sub: "admin";
    iat: number;
    exp: number;
}>;
export type JWTPayload = z.infer<typeof JWTPayloadSchema>;
//# sourceMappingURL=auth.d.ts.map