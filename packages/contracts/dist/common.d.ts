import { z } from 'zod';
export declare const StatusEnum: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
export type RequestStatus = z.infer<typeof StatusEnum>;
export declare const PaginationQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    status?: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED" | undefined;
}, {
    status?: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED" | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export declare const PaginatedResponseSchema: <T extends z.ZodTypeAny>(itemSchema: T) => z.ZodObject<{
    items: z.ZodArray<T, "many">;
    page: z.ZodNumber;
    limit: z.ZodNumber;
    total: z.ZodNumber;
    totalPages: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    items: T["_output"][];
    total: number;
    totalPages: number;
}, {
    page: number;
    limit: number;
    items: T["_input"][];
    total: number;
    totalPages: number;
}>;
export declare const ErrorResponseSchema: z.ZodObject<{
    statusCode: z.ZodNumber;
    error: z.ZodString;
    message: z.ZodString;
    details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    message: string;
    statusCode: number;
    error: string;
    details?: Record<string, unknown> | undefined;
}, {
    message: string;
    statusCode: number;
    error: string;
    details?: Record<string, unknown> | undefined;
}>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
export declare const AttachmentSchema: z.ZodObject<{
    fileId: z.ZodString;
    originalName: z.ZodString;
    mimeType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
    size: z.ZodNumber;
    uploadedAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    fileId: string;
    originalName: string;
    mimeType: "application/pdf" | "image/png" | "image/jpeg";
    size: number;
    uploadedAt: string;
}, {
    fileId: string;
    originalName: string;
    mimeType: "application/pdf" | "image/png" | "image/jpeg";
    size: number;
    uploadedAt: string;
}>;
export type Attachment = z.infer<typeof AttachmentSchema>;
export declare const StatusTransitionSchema: z.ZodObject<{
    from: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
    to: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
    at: z.ZodString;
    by: z.ZodEnum<["customer", "admin"]>;
    adminId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    at: string;
    from: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    to: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    by: "admin" | "customer";
    adminId?: string | undefined;
}, {
    at: string;
    from: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    to: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    by: "admin" | "customer";
    adminId?: string | undefined;
}>;
export type StatusTransition = z.infer<typeof StatusTransitionSchema>;
//# sourceMappingURL=common.d.ts.map