import Fastify, { FastifyInstance, FastifySchemaCompiler, FastifySchema, FastifySerializerCompiler } from 'fastify';
import type { FastifyValidationResult } from 'fastify/types/schema.js';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { MongoClient, Db } from 'mongodb';
import { publicRoutes } from './routes/public.routes.js';
import { adminRoutes } from './routes/admin.routes.js';
import { RequestRepository } from './repositories/request.repository.js';
import { RequestService } from './services/request.service.js';
import { S3StorageAdapter, LocalStorageAdapter, InMemoryStorageAdapter, StorageAdapter } from './plugins/storage.adapter.js';

declare module 'fastify' {
  interface FastifyRequest {
  }
  interface FastifyInstance {
    requestService: RequestService;
    storage: StorageAdapter;
    db: Db;
  }
}

// Zod schema runtime check (not a type predicate to avoid TS issues)
function isZodSchema(schema: FastifySchema): boolean {
  return typeof schema === 'object' && schema !== null && '_def' in (schema as Record<string, unknown>);
}

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });

  // Use zod-to-json-schema to convert Zod schemas to JSON Schema for Fastify 5 validation
  // Set global validator compiler to handle Zod schemas
  const validatorCompiler: FastifySchemaCompiler<FastifySchema> = ({ schema }) => {
    return ((data: unknown) => {
      // If schema is a Zod schema, use safeParse for validation
      if (isZodSchema(schema)) {
        const result = (schema as { safeParse: (data: unknown) => { success: boolean; error?: Error; data?: unknown } }).safeParse(data);
        if (!result.success) {
          throw result.error;
        }
        return result.data;
      }
      // Otherwise use standard JSON Schema validation (handled by Fastify's AJV)
      return data;
    }) as FastifyValidationResult;
  };
  app.setValidatorCompiler(validatorCompiler);

  // Set global serializer compiler to handle Zod schemas in responses
  const serializerCompiler: FastifySerializerCompiler<FastifySchema> = () => {
    return (data: unknown): string => {
      // Fastify 5 will use this for response serialization
      return JSON.stringify(data);
    };
  };
  app.setSerializerCompiler(serializerCompiler);

  // Plugins
  await app.register(cookie);
  await app.register(cors, { origin: true, credentials: true });
  await app.register(multipart, { limits: { fileSize: 10 * 1024 * 1024, files: 5 } });

  // MongoDB connection
  const mongoUri = process.env['MONGODB_URI'] ?? 'mongodb://localhost:27017';
  const dbName = process.env['MONGODB_DB'] ?? 'escoramento';
  const client = new MongoClient(mongoUri);
  await client.connect();
  const db = client.db(dbName);
  app.db = db;

  // Create indexes
  const requestRepo = new RequestRepository(db);
  await requestRepo.createIndexes();

  // Storage adapter
  const storageDriver = process.env['FILE_STORAGE_DRIVER'] ?? 'local';
  let storage: StorageAdapter;
  if (storageDriver === 's3') {
    // Fail explicitly if S3 is misconfigured — no silent fallback to local.
    storage = new S3StorageAdapter();
  } else if (storageDriver === 'local') {
    storage = new LocalStorageAdapter();
  } else if (storageDriver === 'memory') {
    storage = new InMemoryStorageAdapter();
  } else {
    throw new Error(`Invalid FILE_STORAGE_DRIVER: ${storageDriver}. Use 'local', 's3', or 'memory'.`);
  }
  app.storage = storage;

  // Services
  const requestService = new RequestService(requestRepo, storage);
  app.requestService = requestService;

  // Backfill protocolo for existing records missing it
  await requestService.backfillProtocols();

  // Health check
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  // Routes
  await app.register(publicRoutes, { prefix: '/api/public' });
  await app.register(adminRoutes, { prefix: '/api/admin' });

  // Graceful shutdown
  const close = async () => {
    await app.close();
    await client.close();
  };
  process.on('SIGTERM', close);
  process.on('SIGINT', close);

  return app;
}