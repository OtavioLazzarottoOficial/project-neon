import express from 'express';
import request from 'supertest';
import { cors } from '@/infra/http/middlewares/cors';

function makeApp(origins: string[]) {
  const app = express();
  app.use(cors(origins));
  app.get('/ping', (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe('cors middleware', () => {
  const app = makeApp(['https://nexo.vercel.app']);

  it('allows a listed origin', async () => {
    const response = await request(app).get('/ping').set('Origin', 'https://nexo.vercel.app').expect(200);

    expect(response.headers['access-control-allow-origin']).toBe('https://nexo.vercel.app');
    expect(response.headers.vary).toContain('Origin');
    expect(response.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('answers the preflight of a listed origin', async () => {
    const response = await request(app)
      .options('/ping')
      .set('Origin', 'https://nexo.vercel.app')
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'authorization, content-type')
      .expect(204);

    expect(response.headers['access-control-allow-methods']).toContain('PATCH');
    expect(response.headers['access-control-allow-headers']).toContain('Authorization');
  });

  it('sends no CORS headers to another origin', async () => {
    const response = await request(app).get('/ping').set('Origin', 'https://evil.example').expect(200);

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not answer the preflight of another origin', async () => {
    const response = await request(app).options('/ping').set('Origin', 'https://evil.example');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    expect(response.headers['access-control-allow-methods']).toBeUndefined();
  });

  it('works without an Origin header (same origin, curl)', async () => {
    const response = await request(app).get('/ping').expect(200);

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does nothing when no origin is configured', async () => {
    const response = await request(makeApp([])).get('/ping').set('Origin', 'https://nexo.vercel.app').expect(200);

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    expect(response.headers.vary).toBeUndefined();
  });
});
