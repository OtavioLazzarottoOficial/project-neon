import request from 'supertest';
import type { Express } from 'express';
import { makeUser } from '@test/identity/factories/make-user';
import { FakePasswordResetMailer } from '@test/identity/mail/fake-password-reset-mailer';
import { setupE2E } from '@test/setup-e2e';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { RedisService } from '@/infra/database/redis/redis.service';
import { createApp } from '@/infra/http/app';
import { PASSWORD_RECOVERY_LIMITS } from '@/modules/identity/infra/http/middlewares/password-recovery-rate-limit';

let prisma: PrismaService;
let mailer: FakePasswordResetMailer;
let teardown: () => Promise<void>;
let useFreshRateLimits: () => void;
let redis: RedisService;
let schemaId: string;
let app: Express;

const { forgotPerEmail, forgotPerIp, resetPerIp } = PASSWORD_RECOVERY_LIMITS;

function forgot(email: string) {
  return request(app).post('/password/forgot').send({ email });
}

describe('Password recovery rate limit (e2e)', () => {
  beforeAll(async () => {
    ({ prisma, mailer, teardown, useFreshRateLimits, redis, schemaId } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  // Cada teste usa um app novo, com contadores zerados no Redis
  beforeEach(() => {
    useFreshRateLimits();
    app = createApp();
  });

  it('should limit forgot requests per email, even with different casing', async () => {
    const user = makeUser({ email: 'john@doe.com' });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
    const sentBefore = mailer.sent.length;

    for (let i = 0; i < forgotPerEmail.limit; i++) {
      await forgot(i % 2 === 0 ? 'john@doe.com' : 'JOHN@doe.com').expect(202);
    }

    const blocked = await forgot('John@Doe.com');

    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toBe('Muitas tentativas de recuperação de senha. Tente novamente mais tarde.');
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(mailer.sent.length - sentBefore).toBeLessThanOrEqual(forgotPerEmail.limit);

    // Outro e-mail, do mesmo IP, ainda passa
    await forgot('mary@doe.com').expect(202);
  });

  it('should apply the per-email limit to unknown emails too', async () => {
    for (let i = 0; i < forgotPerEmail.limit; i++) {
      await forgot('nobody@doe.com').expect(202);
    }

    expect((await forgot('nobody@doe.com')).status).toBe(429);
  });

  it('should limit forgot requests per IP across different emails', async () => {
    for (let i = 0; i < forgotPerIp.limit; i++) {
      await forgot(`user${i}@doe.com`).expect(202);
    }

    expect((await forgot('another@doe.com')).status).toBe(429);
  });

  it('should limit reset attempts per IP', async () => {
    for (let i = 0; i < resetPerIp.limit; i++) {
      await request(app).post('/password/reset').send({ token: `wrong-${i}`, newPassword: 'new-password' }).expect(400);
    }

    const blocked = await request(app).post('/password/reset').send({ token: 'wrong', newPassword: 'new-password' });

    expect(blocked.status).toBe(429);
  });

  it('should store the counters in Redis and keep them for a new app instance', async () => {
    await forgot('restart@doe.com').expect(202);

    const keys = await redis.client.keys(`test:${schemaId}:*forgot-per-email:email:restart@doe.com`);
    expect(keys).toHaveLength(1);
    expect(await redis.client.get(keys[0])).toBe('1');
    expect(await redis.client.pTTL(keys[0])).toBeGreaterThan(0);

    // Simula um restart da API: app novo, mesmos contadores
    for (let i = 1; i < forgotPerEmail.limit; i++) {
      app = createApp();
      await forgot('restart@doe.com').expect(202);
    }
    app = createApp();
    expect((await forgot('restart@doe.com')).status).toBe(429);
  });

  it('should expose the remaining attempts in the RateLimit headers', async () => {
    const response = await forgot('headers@doe.com');

    expect(response.status).toBe(202);
    expect(response.headers['ratelimit-policy']).toBeDefined();
    expect(response.headers['ratelimit']).toBeDefined();
  });
});
