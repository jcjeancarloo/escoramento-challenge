import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { validateFile, validateFileCount, FileValidationError } from '../services/file.service.js';
import { CreateRequestSchema, CreateRequestResponseSchema, TrackQuerySchema, TrackResponseSchema, ErrorResponseSchema } from '@escoramento/contracts';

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
    // Parse multipart using request.parts() to handle fields and files correctly.
    // Each file stream is consumed immediately (toBuffer()) inside the loop so that
    // @fastify/busboy is never blocked waiting for an unconsumed stream to drain.
    // Without this, backpressure on full stream buffers pauses busboy and the
    // iterator never yields the next part — the request hangs with multiple files.
    const fields: Record<string, string> = {};
    const uploadedFiles: Array<{ originalName: string; mimeType: string; buffer: Buffer }> = [];

    for await (const part of request.parts()) {
      if (part.type === 'field') {
        fields[part.fieldname] = part.value as string;
      } else if (part.type === 'file') {
        const buffer = await part.toBuffer();
        uploadedFiles.push({
          originalName: part.filename,
          mimeType: part.mimetype,
          buffer,
        });
      }
    }

    // Validate form fields (name, email, phone, description) — persisted as
    // customer.{name,email,phone} and description on the request document.
    const bodyValidation = CreateRequestSchema.safeParse(fields);
    if (!bodyValidation.success) {
      return reply.code(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        details: bodyValidation.error.flatten().fieldErrors,
      });
    }

    const input = bodyValidation.data;

    // Validate file count (max 5) before any storage or persistence.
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

    // Validate all files upfront (size, MIME, magic bytes) before creating the
    // request so invalid uploads never leave a partial record in MongoDB.
    const validatedFiles: Array<{ originalName: string; mimeType: string; size: number; buffer: Buffer }> = [];
    for (const file of uploadedFiles) {
      try {
        const validated = await validateFile({
          originalName: file.originalName,
          buffer: file.buffer,
          size: file.buffer.length,
        });
        validatedFiles.push({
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

    // Create request only after all fields and files are validated.
    const { request: createdRequest, consultationToken } = await requestService.createRequest({
      ...input,
      attachments: [],
    });

    // Upload files and add as attachments sequentially. If storage or persistence
    // fails for any attachment, RequestService.addAttachment compensates by
    // deleting the storage object; the request document remains intact with the
    // attachments that were already added. No duplicate or partial request records.
    for (const validated of validatedFiles) {
      try {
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
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal Server Error',
          message: err instanceof Error ? err.message : 'Failed to store attachment',
        });
      }
    }

    return reply.code(201).send({
      requestId: createdRequest.requestId,
      protocol: createdRequest.protocol,
      consultationToken,
      status: createdRequest.status,
      createdAt: createdRequest.createdAt.toISOString(),
      message: 'Request created successfully. Save the consultation token - it cannot be recovered.',
    });
  });

  app.get('/requests/:protocol/track', {
    schema: {
      params: z.object({ protocol: z.string() }),
      querystring: TrackQuerySchema,
      response: {
        200: TrackResponseSchema,
        400: ErrorResponseSchema,
        404: ErrorResponseSchema,
      },
    },
  }, async (request, reply) => {
    const params = request.params as { protocol: string };
    const query = request.query as { token: string };
    const doc = await requestService.getRequestForTracking(params.protocol, query.token);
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
