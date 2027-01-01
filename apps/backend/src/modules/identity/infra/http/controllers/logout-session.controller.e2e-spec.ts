import request from 'supertest';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

async function createUser(email: string) {
  const user = makeUser({ email, password: await hash('123456', 8) });
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return user;
}

async function login(email: string) {
  const response = await request(app).post('/sessions').send({ email, password: '123456' });
  return response.body as { access_token: string; refresh_token: string };
}

function logout(refreshToken: string) {
  return request(app).post('/sessions/logout').send({ refresh_token: refreshToken });
}

function refresh(refreshToken: string) {
  return request(app).post('/sessions/refresh').send({ refresh_token: refreshToken });
}

describe('Logout Session (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /sessions/logout should end only the current session', async () => {
    const user = await createUser('john@doe.com');
    const laptop = await login('john@doe.com');
    const phone = await login('john@doe.com');

    const response = await logout(laptop.refresh_token);

    expect(response.status).toBe(204);
    expect((await refresh(laptop.refresh_token)).status).toBe(401);
    expect((await refresh(phone.refresh_token)).status).toBe(200);
    expect(await prisma.user.findUnique({ where: { id: user.id.toString() } })).toMatchObject({ tokenVersion: 0 });
  });

  it('[POST] /sessions/logout should be safe to repeat and not count as a stolen token', async () => {
    await createUser('mary@doe.com');
    const current = await login('mary@doe.com');
    const other = await login('mary@doe.com');

    await logout(current.refresh_token).expect(204);
    await logout(current.refresh_token).expect(204);
    await refresh(current.refresh_token).expect(401);

    // Repetir o logout ou tentar renovar depois dele não derruba as outras sessões
    expect((await refresh(other.refresh_token)).status).toBe(200);
  });

  it('[POST] /sessions/logout should work with an unknown token and require a token in the body', async () => {
    expect((await logout('unknown-token')).status).toBe(204);
    expect((await request(app).post('/sessions/logout').send({})).status).toBe(400);
  });
});
