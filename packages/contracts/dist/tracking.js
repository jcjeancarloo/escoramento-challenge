import { z } from 'zod';
import { StatusEnum } from './common.js';
export const TrackQuerySchema = z.object({
    token: z.string().min(1),
});
export const TrackResponseSchema = z.object({
    requestId: z.string().uuid(),
    protocol: z.string(),
    status: StatusEnum,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
});
