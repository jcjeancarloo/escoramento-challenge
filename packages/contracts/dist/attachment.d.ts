import { z } from 'zod';
export declare const UploadAttachmentResponseSchema: z.ZodObject<{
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
export type UploadAttachmentResponse = z.infer<typeof UploadAttachmentResponseSchema>;
export declare const AttachmentListResponseSchema: z.ZodArray<z.ZodObject<{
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
}>, "many">;
export type AttachmentListResponse = z.infer<typeof AttachmentListResponseSchema>;
export declare const SignedUrlResponseSchema: z.ZodObject<{
    url: z.ZodString;
    expiresIn: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    url: string;
    expiresIn: number;
}, {
    url: string;
    expiresIn: number;
}>;
export type SignedUrlResponse = z.infer<typeof SignedUrlResponseSchema>;
export declare const MAX_FILES_PER_REQUEST = 5;
export declare const MAX_FILE_SIZE: number;
export declare const ALLOWED_MIME_TYPES: readonly ["application/pdf", "image/png", "image/jpeg"];
//# sourceMappingURL=attachment.d.ts.map