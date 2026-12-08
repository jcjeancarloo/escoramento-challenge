import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { RequestService } from '../services/request.service.js';
import { validateFile, validateFileCount, FileValidationError } from '../services/file.service.js';
import { CreateRequestSchema, CreateRequestResponseSchema, TrackQuerySchema, TrackResponseSchema, ErrorResponseSchema, CreateRequestInput } from '@escoramento/contracts';
import { MultipartFile } from '@fastify/multipart';

export const publicRoutes: FastifyPluginAsync = async (app) => {
  const requestService = app.requestService;

  app.post('/requests', {
    schema: {
      // Body validation is handled manually in handler after multipart parsing
      response: {
        201: CreateRequestResponseSchema,
        400: ErrorResponseSchema,
        500: ErrorResponseSchema,
      },
    },
  }, async (request, reply) => {
    // Validate form fields (body is parsed by multipart plugin)
    const bodyValidation = CreateRequestSchema.safeParse(request.body);
    if (!bodyValidation.success) {
      return reply.code(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        details: bodyValidation.error.flatten().fieldErrors,
      });
    }

    const input = bodyValidation.data;

    // Collect files from multipart (request.files is an async iterator)
    const uploadedFiles: MultipartFile[] = [];
    for await (const file of request.files()) {
      uploadedFiles.push(file);
    }

    // Validate file count
    try {
      validateFileCount(uploadedFiles.length);
    } catch (err) {
      if (err instanceof FileValidationError) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: err.message,
        });
      }
      throw err;
    }

    // Create request first (without attachments) to get requestId
    const { request: createdRequest, consultationToken } = await requestService.createRequest({
      ...input,
      attachments: [],
    });

    // Upload files and add as attachments
    for (const file of uploadedFiles) {
      try {
        const buffer = await file.toBuffer();
        const validated = await validateFile({
          originalName: file.filename,
          buffer,
          size: buffer.length,
        });
        await requestService.addAttachment(createdRequest.requestId, {
          originalName: validated.originalName,
          mimeType: validated.mimeType,
          size: validated.size,
          buffer: validated.buffer,
        });
      } catch (err) {
        if (err instanceof FileValidationError) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: err.message,
          });
        }
        throw err;
      }
    }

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
