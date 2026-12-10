import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, Db } from 'mongodb';
import { buildApp } from '../../src/app.js';
import { setupTestEnv } from '../utils/test-helpers.js';
import { createValidPdfBuffer, createValidPngBuffer } from '../utils/test-helpers.js';

setupTestEnv();

let mongod: MongoMemoryServer;
let client: MongoClient;
let db: Db;

beforeAll(async () => {
  process.env['FILE_STORAGE_DRIVER'] = 'memory';
  process.env['MONGODB_DB'] = 'escoramento_test_http';
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  process.env['MONGODB_URI'] = uri;
  client = new MongoClient(uri);
  await client.connect();
  db = client.db('escoramento_test_http');
});

afterAll(async () => {
  await client.close();
  await mongod.stop();
});

beforeEach(async () => {
  await db.collection('requests').deleteMany({});
});

function baseInput() {
  return {
    name: 'Cliente HTTP',
    email: 'cliente.http@teste.com',
    phone: '11999999999',
    description: 'Teste de integração HTTP',
  };
}

function toFormData(fields: Record<string, string>, files: Array<{ name: string; file: File }> = []) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  for (const { name, file } of files) fd.append(name, file);
  return fd;
}

describe('HTTP — POST /api/public/requests', () => {
  it('should create a request with zero attachments and return 201', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { requestId: string; consultationToken: string; status: string; protocol: string };
    expect(body.requestId).toBeDefined();
    expect(body.consultationToken).toBeDefined();
    expect(body.status).toBe('PENDING');
    expect(body.protocol).toBeDefined();
    await app.close();
  });

  it('should create a request with one valid PDF attachment', async () => {
    const app = await buildApp();
    const pdf = createValidPdfBuffer();
    const res = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput(), [{ name: 'files', file: new File([pdf], 'doc.pdf', { type: 'application/pdf' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { requestId: string; consultationToken: string };
    expect(body.requestId).toBeDefined();
    await app.close();
  });

  it('should reject invalid file type with 400', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput(), [{ name: 'files', file: new File(['notapdf'], 'bad.exe', { type: 'application/octet-stream' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json() as { message: string };
    expect(body.message).toBeDefined();
    await app.close();
  });

  it('should reject file with fake magic bytes despite valid extension', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput(), [{ name: 'files', file: new File(['this is not a pdf'], 'fake.pdf', { type: 'application/pdf' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it('should reject more than 5 attachments with 413 (multipart file limit)', async () => {
    const app = await buildApp();
    const pdf = createValidPdfBuffer();
    const files = Array.from({ length: 6 }, (_, i) => ({ name: 'files' as const, file: new File([pdf], `f${i}.pdf`, { type: 'application/pdf' }) }));
    const res = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput(), files),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(413);
    await app.close();
  });

  it('should reject oversized file (>10 MB) with 413 (multipart size limit)', async () => {
    const app = await buildApp();
    const oversized = Buffer.alloc(10 * 1024 * 1024 + 1);
    const res = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput(), [{ name: 'files', file: new File([oversized], 'big.pdf', { type: 'application/pdf' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(413);
    await app.close();
  });

  it('should reject missing required fields with 400', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData({ name: 'Only name' }),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });
});

describe('HTTP — GET /api/public/requests/:protocol/track', () => {
  it('should return request status with valid token', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string; consultationToken: string; protocol: string };

    const res = await app.inject({
      method: 'GET',
      url: `/api/public/requests/${created.protocol}/track?token=${created.consultationToken}`,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { requestId: string; status: string };
    expect(body.requestId).toBe(created.requestId);
    expect(body.status).toBe('PENDING');
    await app.close();
  });

  it('should return 404 with invalid token', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { protocol: string };

    const res = await app.inject({
      method: 'GET',
      url: `/api/public/requests/${created.protocol}/track?token=wrong-token`,
    });
    expect(res.statusCode).toBe(404);
    await app.close();
  });

  it('should return 404 for non-existent protocol', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'GET',
      url: '/api/public/requests/00000000-0000-0000-0000-000000000000/track?token=abc',
    });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});

describe('HTTP — GET /api/admin/requests (list + pagination + filter)', () => {
  const input = baseInput();

  async function seedRequests(app: Awaited<ReturnType<typeof buildApp>>) {
    // 2 PENDING
    await app.inject({ method: 'POST', url: '/api/public/requests', body: toFormData({ ...input, email: 'a@test.com' }), headers: { 'content-type': 'multipart/form-data' } });
    await app.inject({ method: 'POST', url: '/api/public/requests', body: toFormData({ ...input, email: 'b@test.com' }), headers: { 'content-type': 'multipart/form-data' } });
    // 1 UNDER_REVIEW
    const r3 = await app.inject({ method: 'POST', url: '/api/public/requests', body: toFormData({ ...input, email: 'c@test.com' }), headers: { 'content-type': 'multipart/form-data' } });
    const id3 = (r3.json() as { requestId: string }).requestId;
    await app.inject({ method: 'PATCH', url: `/api/admin/requests/${id3}/status`, body: JSON.stringify({ status: 'UNDER_REVIEW' }), headers: { 'content-type': 'application/json' } });
    // 1 APPROVED
    const r4 = await app.inject({ method: 'POST', url: '/api/public/requests', body: toFormData({ ...input, email: 'd@test.com' }), headers: { 'content-type': 'multipart/form-data' } });
    const id4 = (r4.json() as { requestId: string }).requestId;
    await app.inject({ method: 'PATCH', url: `/api/admin/requests/${id4}/status`, body: JSON.stringify({ status: 'UNDER_REVIEW' }), headers: { 'content-type': 'application/json' } });
    await app.inject({ method: 'PATCH', url: `/api/admin/requests/${id4}/status`, body: JSON.stringify({ status: 'APPROVED' }), headers: { 'content-type': 'application/json' } });
  }

  it('should list paginated results', async () => {
    await db.collection('requests').deleteMany({});
    const app = await buildApp();
    await seedRequests(app);
    const p1 = await app.inject({ method: 'GET', url: '/api/admin/requests?page=1&limit=2' });
    expect(p1.statusCode).toBe(200);
    const b1 = p1.json() as { items: any[]; total: number; page: number; limit: number; totalPages: number };
    expect(b1.items).toHaveLength(2);
    expect(b1.total).toBe(4);
    expect(b1.totalPages).toBe(2);

    const p2 = await app.inject({ method: 'GET', url: '/api/admin/requests?page=2&limit=2' });
    const b2 = p2.json() as { items: any[]; total: number };
    expect(b2.items).toHaveLength(2);
    expect(b2.total).toBe(4);
    await app.close();
  });

  it('should filter by status', async () => {
    await db.collection('requests').deleteMany({});
    const app = await buildApp();
    await seedRequests(app);
    const pending = await app.inject({ method: 'GET', url: '/api/admin/requests?status=PENDING' });
    const bp = pending.json() as { total: number };
    expect(bp.total).toBe(2);

    const underReview = await app.inject({ method: 'GET', url: '/api/admin/requests?status=UNDER_REVIEW' });
    const bur = underReview.json() as { total: number };
    expect(bur.total).toBe(1);

    const approved = await app.inject({ method: 'GET', url: '/api/admin/requests?status=APPROVED' });
    const ba = approved.json() as { total: number };
    expect(ba.total).toBe(1);
    await app.close();
  });

  it('should return empty for non-existent status', async () => {
    const app = await buildApp();
    await seedRequests(app);
    const res = await app.inject({ method: 'GET', url: '/api/admin/requests?status=CANCELLED' });
    const b = res.json() as { total: number; items: any[] };
    expect(b.total).toBe(0);
    expect(b.items).toHaveLength(0);
    await app.close();
  });
});

describe('HTTP — GET/PATCH /api/admin/requests/:id', () => {
  it('should return request detail with attachments', async () => {
    const app = await buildApp();
    const pdf = createValidPdfBuffer();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput(), [{ name: 'files', file: new File([pdf], 'doc.pdf', { type: 'application/pdf' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const res = await app.inject({ method: 'GET', url: `/api/admin/requests/${created.requestId}` });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { requestId: string; protocol: string; status: string; attachments: any[] };
    expect(body.requestId).toBe(created.requestId);
    expect(body.attachments).toHaveLength(1);
    await app.close();
  });

  it('should return 404 for non-existent request detail', async () => {
    const app = await buildApp();
    const res = await app.inject({ method: 'GET', url: '/api/admin/requests/00000000-0000-0000-0000-000000000000' });
    expect(res.statusCode).toBe(404);
    await app.close();
  });

  it('should update request fields and return 200', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const res = await app.inject({
      method: 'PATCH',
      url: `/api/admin/requests/${created.requestId}`,
      body: JSON.stringify({ description: 'Updated via HTTP', name: 'Nome Atualizado' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { description: string; customer: { name: string } };
    expect(body.description).toBe('Updated via HTTP');
    expect(body.customer.name).toBe('Nome Atualizado');
    await app.close();
  });

  it('should return 404 when updating non-existent request', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/admin/requests/00000000-0000-0000-0000-000000000000',
      body: JSON.stringify({ description: 'x' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});

describe('HTTP — PATCH /api/admin/requests/:id/status (transition validation)', () => {
  it('should allow valid transition PENDING -> UNDER_REVIEW', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const res = await app.inject({
      method: 'PATCH',
      url: `/api/admin/requests/${created.requestId}/status`,
      body: JSON.stringify({ status: 'UNDER_REVIEW' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { status: string; statusHistory: any[] };
    expect(body.status).toBe('UNDER_REVIEW');
    expect(body.statusHistory).toHaveLength(2);
    await app.close();
  });

  it('should reject invalid transition PENDING -> APPROVED with 400', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const res = await app.inject({
      method: 'PATCH',
      url: `/api/admin/requests/${created.requestId}/status`,
      body: JSON.stringify({ status: 'APPROVED' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it('should reject transition from terminal state APPROVED', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    await app.inject({
      method: 'PATCH',
      url: `/api/admin/requests/${created.requestId}/status`,
      body: JSON.stringify({ status: 'UNDER_REVIEW' }),
      headers: { 'content-type': 'application/json' },
    });
    await app.inject({
      method: 'PATCH',
      url: `/api/admin/requests/${created.requestId}/status`,
      body: JSON.stringify({ status: 'APPROVED' }),
      headers: { 'content-type': 'application/json' },
    });

    const res = await app.inject({
      method: 'PATCH',
      url: `/api/admin/requests/${created.requestId}/status`,
      body: JSON.stringify({ status: 'PENDING' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it('should return 404 for status change on non-existent request', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/admin/requests/00000000-0000-0000-0000-000000000000/status',
      body: JSON.stringify({ status: 'UNDER_REVIEW' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});

describe('HTTP — POST/DELETE/GET /api/admin/requests/:id/attachments', () => {
  it('should add an attachment and return 201', async () => {
    const app = await buildApp();
    const png = createValidPngBuffer();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const res = await app.inject({
      method: 'POST',
      url: `/api/admin/requests/${created.requestId}/attachments`,
      body: toFormData({}, [{ name: 'file', file: new File([png], 'image.png', { type: 'image/png' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as any[];
    expect(body).toHaveLength(1);
    expect(body[0].originalName).toBe('image.png');
    await app.close();
  });

  it('should reject 6th attachment with 400', async () => {
    const app = await buildApp();
    const pdf = createValidPdfBuffer();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    for (let i = 0; i < 5; i++) {
      await app.inject({
        method: 'POST',
        url: `/api/admin/requests/${created.requestId}/attachments`,
        body: toFormData({}, [{ name: 'file', file: new File([pdf], `f${i}.pdf`, { type: 'application/pdf' }) }]),
        headers: { 'content-type': 'multipart/form-data' },
      });
    }

    const res = await app.inject({
      method: 'POST',
      url: `/api/admin/requests/${created.requestId}/attachments`,
      body: toFormData({}, [{ name: 'file', file: new File([pdf], 'f6.pdf', { type: 'application/pdf' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it('should return 500 when adding attachment to non-existent request', async () => {
    const app = await buildApp();
    const pdf = createValidPdfBuffer();
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/requests/00000000-0000-0000-0000-000000000000/attachments',
      body: toFormData({}, [{ name: 'file', file: new File([pdf], 'f.pdf', { type: 'application/pdf' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    expect(res.statusCode).toBe(500);
    await app.close();
  });

  it('should delete an attachment and return 200', async () => {
    const app = await buildApp();
    const pdf = createValidPdfBuffer();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const add = await app.inject({
      method: 'POST',
      url: `/api/admin/requests/${created.requestId}/attachments`,
      body: toFormData({}, [{ name: 'file', file: new File([pdf], 'doc.pdf', { type: 'application/pdf' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const attachment = (add.json() as any[])[0];

    const del = await app.inject({
      method: 'DELETE',
      url: `/api/admin/requests/${created.requestId}/attachments/${attachment.fileId}`,
    });
    expect(del.statusCode).toBe(200);
    const body = del.json() as { message: string };
    expect(body.message).toBe('Attachment deleted');
    await app.close();
  });

  it('should return 404 when deleting non-existent attachment', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const res = await app.inject({
      method: 'DELETE',
      url: `/api/admin/requests/${created.requestId}/attachments/00000000-0000-0000-0000-000000000000`,
    });
    expect(res.statusCode).toBe(404);
    await app.close();
  });

  it('should download existing attachment with 200 and correct content', async () => {
    const app = await buildApp();
    const png = createValidPngBuffer();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const add = await app.inject({
      method: 'POST',
      url: `/api/admin/requests/${created.requestId}/attachments`,
      body: toFormData({}, [{ name: 'file', file: new File([png], 'image.png', { type: 'image/png' }) }]),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const attachment = (add.json() as any[])[0];

    const res = await app.inject({
      method: 'GET',
      url: `/api/admin/requests/${created.requestId}/attachments/${attachment.fileId}`,
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('image/png');
    expect(Number(res.headers['content-length'])).toBe(png.length);
    await app.close();
  });

  it('should return 404 when downloading non-existent attachment', async () => {
    const app = await buildApp();
    const create = await app.inject({
      method: 'POST',
      url: '/api/public/requests',
      body: toFormData(baseInput()),
      headers: { 'content-type': 'multipart/form-data' },
    });
    const created = create.json() as { requestId: string };

    const res = await app.inject({
      method: 'GET',
      url: `/api/admin/requests/${created.requestId}/attachments/00000000-0000-0000-0000-000000000000`,
    });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});
