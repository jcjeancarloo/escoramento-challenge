import { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { RequestService } from '../services/request.service.js';
import { CreateRequestSchema, CreateRequestResponseSchema, TrackQuerySchema, TrackResponseSchema, ErrorResponseSchema, CreateRequestInput } from '@escoramento/contracts';

export const publicRoutes: FastifyPluginAsyncZod = async (app) => {
  const requestService = app.requestService;

  app.post('/requests', {
    schema: {
      body: CreateRequestSchema,
      response: {
        201: CreateRequestResponseSchema,
        400: ErrorResponseSchema,
        500: ErrorResponseSchema,
      },
    },
  }, async (request, reply) => {
    const { request: createdRequest, consultationToken } = await requestService.createRequest(request.body as CreateRequestInput);
    return reply.code(201).send({
      requestId: createdRequest.requestId,
      consultationToken,
      status: createdRequest.status,
      createdAt: createdRequest.createdAt.toISOString(),
      message: 'Request created successfully. Save the consultation token - it cannot be recovered.',
    });
  });

  app.get('/requests/:requestId/track', {
    schema: {
      params: z.object({ requestId: z.string().uuid() }),
      querystring: TrackQuerySchema,
      response: {
        200: TrackResponseSchema,
        400: ErrorResponseSchema,
        404: ErrorResponseSchema,
      },
    },
  }, async (request, reply) => {
    const params = request.params as { requestId: string };
    const query = request.query as { token: string };
    const doc = await requestService.getRequestForTracking(params.requestId, query.token);
    if (!doc) {
      return reply.code(404).send({ statusCode: 404, error: 'Not Found', message: 'Request not found or invalid token' });
    }
    return {
      requestId: doc.requestId,
      status: doc.status,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  });
};
