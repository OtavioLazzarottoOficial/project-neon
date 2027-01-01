import request from 'supertest';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { createApp } from '@/infra/http/app';
import { LOGIN_LIMITS } from '@/modules/identity/infra/http/middlewares/login-rate-limit';

let prisma: PrismaService;
let teardown: () => Promise<void>;
let useFreshRateLimits: () => void;
let app: Express;

async function createUser(email: string) {
  const user = makeUser({ email, password: await hash('123456', 8) });
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
}

function login(email: string, password: string) {
  return request(app).post('/sessions').send({ email, password });
}

describe('Login rate limit (e2e)', () => {
  beforeAll(async () => {
    ({ prisma, teardown, useFreshRateLimits } = await setupE2E());
    await createUser('john@doe.com');
    await createUser('mary@doe.com');
  });

  afterAll(async () => {
    await teardown();
  });

  // Cada teste usa um app novo, com contadores zerados no Redis
  beforeEach(() => {
    useFreshRateLimits();
    app = createApp();
  });

  it('should block an email after too many failed attempts, even with the right password', async () => {
    for (let i = 0; i < LOGIN_LIMITS.perEmail.limit; i++) {
      await login(i % 2 === 0 ? 'john@doe.com' : 'JOHN@doe.com', 'wrong-password').expect(401);
    }

    const blocked = await login('john@doe.com', '123456');

    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toBe('Muitas tentativas de login. Tente novamente mais tarde.');
    expect(blocked.headers['retry-after']).toBeDefined();

    // Outra conta, do mesmo IP, continua entrando
    expect((await login('mary@doe.com', '123456')).status).toBe(200);
  });

  it('should not count successful logins', async () => {
    for (let i = 0; i < LOGIN_LIMITS.perEmail.limit * 2; i++) {
      await login('john@doe.com', '123456').expect(200);
    }

    for (let i = 0; i < LOGIN_LIMITS.perEmail.limit; i++) {
      await login('john@doe.com', 'wrong-password').expect(401);
    }

    expect((await login('john@doe.com', 'wrong-password')).status).toBe(429);
  });

  it('should count failed attempts for unknown emails too', async () => {
    for (let i = 0; i < LOGIN_LIMITS.perEmail.limit; i++) {
      await login('nobody@doe.com', 'wrong-password').expect(401);
    }

    expect((await login('nobody@doe.com', 'wrong-password')).status).toBe(429);
  });

  it('should block an IP after too many failed attempts across different emails', async () => {
    for (let i = 0; i < LOGIN_LIMITS.perIp.limit; i++) {
      await login(`user${i}@doe.com`, 'wrong-password').expect(401);
    }

    expect((await login('mary@doe.com', '123456')).status).toBe(429);
  });
});
