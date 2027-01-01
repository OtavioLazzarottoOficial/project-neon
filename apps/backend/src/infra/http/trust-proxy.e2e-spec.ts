import request from 'supertest';
import { setupE2E } from '@test/setup-e2e';
import { createApp } from '@/infra/http/app';
import { LOGIN_LIMITS } from '@/modules/identity/infra/http/middlewares/login-rate-limit';

let teardown: () => Promise<void>;
let useFreshRateLimits: () => void;

function failLogin(app: ReturnType<typeof createApp>, email: string, forwardedFor?: string) {
  const req = request(app).post('/sessions');
  if (forwardedFor) req.set('X-Forwarded-For', forwardedFor);
  return req.send({ email, password: 'wrong-password' });
}

async function exhaustIpLimit(app: ReturnType<typeof createApp>, forwardedFor: string) {
  for (let i = 0; i < LOGIN_LIMITS.perIp.limit; i++) {
    await failLogin(app, `user${i}@doe.com`, forwardedFor).expect(401);
  }
}

describe('Trust proxy (e2e)', () => {
  beforeAll(async () => {
    ({ teardown, useFreshRateLimits } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  beforeEach(() => {
    useFreshRateLimits();
  });

  it('should limit each client by its own IP behind one proxy', async () => {
    const app = createApp({ trustProxy: 1 });

    await exhaustIpLimit(app, '203.0.113.10');

    // O cliente que errou demais está bloqueado; outro cliente, pelo mesmo proxy, não
    expect((await failLogin(app, 'other@doe.com', '203.0.113.10')).status).toBe(429);
    expect((await failLogin(app, 'other@doe.com', '203.0.113.20')).status).toBe(401);
  });

  it('should use the IP added by the proxy, not one the client made up', async () => {
    const app = createApp({ trustProxy: 1 });

    await exhaustIpLimit(app, '203.0.113.10');

    // O cliente manda um X-Forwarded-For falso; o proxy acrescenta o IP real no fim
    const spoofed = await failLogin(app, 'other@doe.com', '198.51.100.99, 203.0.113.10');

    expect(spoofed.status).toBe(429);
  });

  it('should ignore X-Forwarded-For when trust proxy is off', async () => {
    const app = createApp({ trustProxy: false });

    await exhaustIpLimit(app, '203.0.113.10');

    // Sem trust proxy, todos contam como o IP da conexão, e o cabeçalho não ajuda a driblar
    expect((await failLogin(app, 'other@doe.com', '203.0.113.20')).status).toBe(429);
  });
});
