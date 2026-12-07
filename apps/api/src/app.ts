import Fastify, { FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { ZodTypeProvider } from '@fastify/type-provider-zod';
import { MongoClient, Db } from 'mongodb';
import { publicRoutes } from './routes/public.routes.js';
import { adminRoutes } from './routes/admin.routes.js';
import { RequestRepository } from './repositories/request.repository.js';
import { RequestService } from './services/request.service.js';
import { AuthService } from './services/auth.service.js';
import { S3StorageAdapter, InMemoryStorageAdapter, StorageAdapter } from './plugins/storage.adapter.js';

declare module 'fastify' {
  interface FastifyRequest {
    admin?: { sub: string; email: string };
  }
  interface FastifyInstance {
    requestService: RequestService;
    authService: AuthService;
    storage: StorageAdapter;
    db: Db;
  }
}

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true }).withTypeProvider<ZodTypeProvider>();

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
  const useMockStorage = process.env['USE_MOCK_STORAGE'] === 'true';
  const storage = useMockStorage ? new InMemoryStorageAdapter() : new S3StorageAdapter();
  app.storage = storage;

  // Services
  const authService = new AuthService();
  const requestService = new RequestService(requestRepo, storage);
  app.authService = authService;
  app.requestService = requestService;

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
