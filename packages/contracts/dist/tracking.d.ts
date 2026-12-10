import { z } from 'zod';
export declare const TrackQuerySchema: z.ZodObject<{
    token: z.ZodString;
}, "strip", z.ZodTypeAny, {
    token: string;
}, {
    token: string;
}>;
export type TrackQuery = z.infer<typeof TrackQuerySchema>;
export declare const TrackResponseSchema: z.ZodObject<{
    requestId: z.ZodString;
    protocol: z.ZodString;
    status: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    createdAt: string;
    updatedAt: string;
}, {
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    createdAt: string;
    updatedAt: string;
}>;
export type TrackResponse = z.infer<typeof TrackResponseSchema>;
//# sourceMappingURL=tracking.d.ts.map