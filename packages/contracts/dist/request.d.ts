import { z } from 'zod';
export declare const CreateRequestSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    phone: z.ZodString;
    description: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    phone: string;
    description: string;
}, {
    name: string;
    email: string;
    phone: string;
    description: string;
}>;
export type CreateRequestInput = z.infer<typeof CreateRequestSchema>;
export declare const CreateRequestResponseSchema: z.ZodObject<{
    requestId: z.ZodString;
    protocol: z.ZodString;
    consultationToken: z.ZodString;
    status: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
    createdAt: z.ZodString;
    message: z.ZodString;
}, "strip", z.ZodTypeAny, {
    message: string;
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    consultationToken: string;
    createdAt: string;
}, {
    message: string;
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    consultationToken: string;
    createdAt: string;
}>;
export type CreateRequestResponse = z.infer<typeof CreateRequestResponseSchema>;
export declare const RequestResponseSchema: z.ZodObject<{
    requestId: z.ZodString;
    protocol: z.ZodString;
    status: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
    customer: z.ZodObject<{
        name: z.ZodString;
        email: z.ZodString;
        phone: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        email: string;
        phone: string;
    }, {
        name: string;
        email: string;
        phone: string;
    }>;
    description: z.ZodString;
    attachments: z.ZodArray<z.ZodObject<{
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
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    statusHistory: z.ZodArray<z.ZodObject<{
        from: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
        to: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
        at: z.ZodString;
        by: z.ZodEnum<["customer", "admin"]>;
        adminId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        from: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        to: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        by: "customer" | "admin";
        adminId?: string | undefined;
    }, {
        at: string;
        from: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        to: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        by: "customer" | "admin";
        adminId?: string | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    description: string;
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    createdAt: string;
    customer: {
        name: string;
        email: string;
        phone: string;
    };
    attachments: {
        fileId: string;
        originalName: string;
        mimeType: "application/pdf" | "image/png" | "image/jpeg";
        size: number;
        uploadedAt: string;
    }[];
    updatedAt: string;
    statusHistory: {
        at: string;
        from: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        to: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        by: "customer" | "admin";
        adminId?: string | undefined;
    }[];
}, {
    description: string;
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    createdAt: string;
    customer: {
        name: string;
        email: string;
        phone: string;
    };
    attachments: {
        fileId: string;
        originalName: string;
        mimeType: "application/pdf" | "image/png" | "image/jpeg";
        size: number;
        uploadedAt: string;
    }[];
    updatedAt: string;
    statusHistory: {
        at: string;
        from: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        to: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        by: "customer" | "admin";
        adminId?: string | undefined;
    }[];
}>;
export type RequestResponse = z.infer<typeof RequestResponseSchema>;
export declare const RequestListItemSchema: z.ZodObject<{
    requestId: z.ZodString;
    protocol: z.ZodString;
    status: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
    customerName: z.ZodString;
    customerEmail: z.ZodString;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    attachmentCount: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    createdAt: string;
    updatedAt: string;
    customerName: string;
    customerEmail: string;
    attachmentCount: number;
}, {
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
    requestId: string;
    protocol: string;
    createdAt: string;
    updatedAt: string;
    customerName: string;
    customerEmail: string;
    attachmentCount: number;
}>;
export type RequestListItem = z.infer<typeof RequestListItemSchema>;
export declare const RequestListResponseSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        requestId: z.ZodString;
        protocol: z.ZodString;
        status: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
        customerName: z.ZodString;
        customerEmail: z.ZodString;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        attachmentCount: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        requestId: string;
        protocol: string;
        createdAt: string;
        updatedAt: string;
        customerName: string;
        customerEmail: string;
        attachmentCount: number;
    }, {
        status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        requestId: string;
        protocol: string;
        createdAt: string;
        updatedAt: string;
        customerName: string;
        customerEmail: string;
        attachmentCount: number;
    }>, "many">;
    page: z.ZodNumber;
    limit: z.ZodNumber;
    total: z.ZodNumber;
    totalPages: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    items: {
        status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        requestId: string;
        protocol: string;
        createdAt: string;
        updatedAt: string;
        customerName: string;
        customerEmail: string;
        attachmentCount: number;
    }[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}, {
    items: {
        status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
        requestId: string;
        protocol: string;
        createdAt: string;
        updatedAt: string;
        customerName: string;
        customerEmail: string;
        attachmentCount: number;
    }[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}>;
export type RequestListResponse = z.infer<typeof RequestListResponseSchema>;
export declare const UpdateRequestSchema: z.ZodEffects<z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodString>;
    phone: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    email?: string | undefined;
    phone?: string | undefined;
    description?: string | undefined;
}, {
    name?: string | undefined;
    email?: string | undefined;
    phone?: string | undefined;
    description?: string | undefined;
}>, {
    name?: string | undefined;
    email?: string | undefined;
    phone?: string | undefined;
    description?: string | undefined;
}, {
    name?: string | undefined;
    email?: string | undefined;
    phone?: string | undefined;
    description?: string | undefined;
}>;
export type UpdateRequestInput = z.infer<typeof UpdateRequestSchema>;
export declare const StatusChangeSchema: z.ZodObject<{
    status: z.ZodEnum<["PENDING", "UNDER_REVIEW", "APPROVED", "CANCELLED"]>;
}, "strip", z.ZodTypeAny, {
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
}, {
    status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "CANCELLED";
}>;
export type StatusChangeInput = z.infer<typeof StatusChangeSchema>;
export declare const VALID_TRANSITIONS: Record<string, string[]>;
export declare function isValidTransition(from: string, to: string): boolean;
//# sourceMappingURL=request.d.ts.map