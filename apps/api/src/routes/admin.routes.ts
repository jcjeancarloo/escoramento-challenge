import { FastifyPluginAsync } from 'fastify';
import {
  RequestListResponseSchema,
  RequestResponseSchema,
  UpdateRequestSchema,
  StatusChangeSchema,
  UploadAttachmentResponseSchema,
  SignedUrlResponseSchema,
  ErrorResponseSchema,
  PaginationQuerySchema,
  PaginationQuery,
  UpdateRequestInput,
  StatusChangeInput
} from '@escoramento/contracts';
import { z } from 'zod';

const RequestStatsSchema = z.object({
  total: z.number(),
  PENDING: z.number(),
  UNDER_REVIEW: z.number(),
  APPROVED: z.number(),
  CANCELLED: z.number(),
});

export const adminRoutes: FastifyPluginAsync = async (app) => {
  const requestService = app.requestService;
  const authService = app.authService;

  // Admin login
  app.post('/auth/login', {
    schema: {
      body: z.object({ email: z.string().email(), password: z.string().min(1) }),
      response: {
        200: z.object({ accessToken: z.string(), expiresIn: z.number(), tokenType: z.literal('Bearer') }),
        401: ErrorResponseSchema,
      },
    },
  }, async (request, reply) => {
    const body = request.body as { email: string; password: string };
    const { email, password } = body;
    const valid = await authService.validateLogin(email, password);
    if (!valid) {
      return reply.code(401).send({ statusCode: 401, error: 'Unauthorized', message: 'Invalid credentials' });
    }
    const accessToken = await authService.createAccessToken(email);
    const refreshToken = await authService.createRefreshToken(email);

    reply.setCookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env['NODE_ENV'] === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
      domain: 'localhost',
    });

    return { accessToken, expiresIn: 900, tokenType: 'Bearer' };
  });

  app.post('/auth/logout', {
    schema: { response: { 200: z.object({ message: z.string() }) } },
  }, async (request, reply) => {
    reply.clearCookie('refreshToken', { path: '/', domain: 'localhost' });
    return { message: 'Logged out' };
  });

  // Auth middleware - skip for login/logout
  app.addHook('preHandler', async (request, reply) => {
    const url = request.url;
    if (url === '/api/admin/auth/login' || url === '/api/admin/auth/logout') {
      return;
    }
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.code(401).send({ statusCode: 401, error: 'Unauthorized', message: 'Missing or invalid token' });
    }
    const token = authHeader.slice(7);
    const payload = await authService.verifyAccessToken(token);
    if (!payload || payload.sub !== 'admin') {
      return reply.code(401).send({ statusCode: 401, error: 'Unauthorized', message: 'Invalid token' });
    }
    request.admin = payload;
  });

  // Get stats
  app.get('/requests/stats', {
    schema: {
      response: { 200: RequestStatsSchema, 401: ErrorResponseSchema },
    },
  }, async () => {
    const stats = await requestService.getStats();
    return stats;
  });

  // List requests
  app.get('/requests', {
    schema: {
      querystring: PaginationQuerySchema,
      response: { 200: RequestListResponseSchema, 401: ErrorResponseSchema },
    },
  }, async (request) => {
    const query = request.query as PaginationQuery;
    // Ensure query params are numbers (Fastify 5 + Zod coercion may not work for querystring)
    const safeQuery = {
      page: Number(query.page) || 1,
      limit: Number(query.limit) || 20,
      status: query.status,
    };
    const result = await requestService.listRequests(safeQuery);
    const totalPages = Math.ceil(result.total / safeQuery.limit);
    return { items: result.items, page: safeQuery.page, limit: safeQuery.limit, total: result.total, totalPages };
  });

  // Get request detail
  app.get('/requests/:id', {
    schema: {
      params: z.object({ id: z.string().uuid() }),
      response: { 200: RequestResponseSchema, 401: ErrorResponseSchema, 404: ErrorResponseSchema },
    },
  }, async (request, reply) => {
    const params = request.params as { id: string };
    const doc = await requestService.getRequestForAdmin(params.id);
    if (!doc) return reply.code(404).send({ statusCode: 404, error: 'Not Found', message: 'Request not found' });
    return {
      requestId: doc.requestId,
      status: doc.status,
      customer: doc.customer,
      description: doc.description,
      attachments: doc.attachments,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
      statusHistory: doc.statusHistory,
    };
  });

  // Update request
  app.patch('/requests/:id', {
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: UpdateRequestSchema,
      response: { 200: RequestResponseSchema, 400: ErrorResponseSchema, 401: ErrorResponseSchema, 404: ErrorResponseSchema },
    },
  }, async (request, reply) => {
    const params = request.params as { id: string };
    const body = request.body as UpdateRequestInput;
    const updates: Record<string, string> = {};
    if (body.name) updates['customer.name'] = body.name;
    if (body.email) updates['customer.email'] = body.email;
    if (body.phone) updates['customer.phone'] = body.phone;
    if (body.description) updates['description'] = body.description;

    const doc = await requestService.updateRequest(params.id, updates);
    if (!doc) return reply.code(404).send({ statusCode: 404, error: 'Not Found', message: 'Request not found' });

    return {
      requestId: doc.requestId,
      status: doc.status,
      customer: doc.customer,
      description: doc.description,
      attachments: doc.attachments,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
      statusHistory: doc.statusHistory,
    };
  });

  // Change status
  app.patch('/requests/:id/status', {
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: StatusChangeSchema,
      response: { 200: RequestResponseSchema, 400: ErrorResponseSchema, 401: ErrorResponseSchema, 404: ErrorResponseSchema },
    },
  }, async (request, reply) => {
    const params = request.params as { id: string };
    const body = request.body as StatusChangeInput;
    try {
      const doc = await requestService.changeStatus(params.id, body.status, request.admin!.email);
      if (!doc) return reply.code(404).send({ statusCode: 404, error: 'Not Found', message: 'Request not found' });

      return {
        requestId: doc.requestId,
        status: doc.status,
        customer: doc.customer,
        description: doc.description,
        attachments: doc.attachments,
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
        statusHistory: doc.statusHistory,
      };
    } catch (e: unknown) {
      const error = e as Error;
      return reply.code(400).send({ statusCode: 400, error: 'Bad Request', message: error.message });
    }
  });

  // Upload attachment
  app.post('/requests/:id/attachments', {
    schema: {
      params: z.object({ id: z.string().uuid() }),
      consumes: ['multipart/form-data'],
      response: { 201: z.array(UploadAttachmentResponseSchema), 400: ErrorResponseSchema, 401: ErrorResponseSchema, 404: ErrorResponseSchema, 500: ErrorResponseSchema },
    },
  }, async (request, reply) => {
    const params = request.params as { id: string };
    const data = await request.file();
    if (!data) return reply.code(400).send({ statusCode: 400, error: 'Bad Request', message: 'No file uploaded' });

    const chunks: Buffer[] = [];
    for await (const chunk of data.file) chunks.push(chunk);
    const buffer = Buffer.concat(chunks);

    try {
      const attachment = await requestService.addAttachment(params.id, {
        originalName: data.filename,
        mimeType: data.mimetype,
        size: buffer.length,
        buffer,
      });
      return reply.code(201).send([attachment]);
    } catch (e: unknown) {
      const error = e as Error;
      const status = error.message.includes('Maximum') ? 400 : 500;
      return reply.code(status).send({ statusCode: status, error: status === 400 ? 'Bad Request' : 'Internal Server Error', message: error.message });
    }
  });

  // Delete attachment
  app.delete('/requests/:id/attachments/:fileId', {
    schema: {
      params: z.object({ id: z.string().uuid(), fileId: z.string().uuid() }),
      response: { 200: z.object({ message: z.string() }), 401: ErrorResponseSchema, 404: ErrorResponseSchema },
    },
  }, async (request, reply) => {
    const params = request.params as { id: string; fileId: string };
    const result = await requestService.removeAttachment(params.id, params.fileId);
    if (!result) return reply.code(404).send({ statusCode: 404, error: 'Not Found', message: 'Attachment not found' });

    try {
      await app.storage.delete(result.s3Key);
    } catch (e) {
      // Log but don't fail - compensating action documented in ADR
      request.log.warn({ err: e, s3Key: result.s3Key }, 'Failed to delete S3 object, metadata already removed');
    }

    return { message: 'Attachment deleted' };
  });

  // Get signed download URL
  app.get('/requests/:id/attachments/:fileId', {
    schema: {
      params: z.object({ id: z.string().uuid(), fileId: z.string().uuid() }),
      response: { 200: SignedUrlResponseSchema, 401: ErrorResponseSchema, 404: ErrorResponseSchema },
    },
  }, async (request, reply) => {
    const params = request.params as { id: string; fileId: string };
    const url = await requestService.getSignedDownloadUrl(params.id, params.fileId);
    if (!url) return reply.code(404).send({ statusCode: 404, error: 'Not Found', message: 'Attachment not found' });
    return { url, expiresIn: 300 };
  });
};
