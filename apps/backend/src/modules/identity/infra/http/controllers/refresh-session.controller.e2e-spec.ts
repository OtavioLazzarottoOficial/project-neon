import request from 'supertest';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { hashOpaqueToken } from '@/modules/identity/domain/application/cryptography/opaque-token';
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

async function login(email: string, password = '123456') {
  const response = await request(app).post('/sessions').send({ email, password });
  return response.body as { access_token: string; refresh_token: string };
}

function refresh(refreshToken: string) {
  return request(app).post('/sessions/refresh').send({ refresh_token: refreshToken });
}

function getMe(accessToken: string) {
  return request(app).get('/me').set('Authorization', `Bearer ${accessToken}`);
}

describe('Refresh Session (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /sessions should return an access token and a refresh token stored only as hash', async () => {
    const user = await createUser('john@doe.com');

    const session = await login('john@doe.com');

    expect(session).toEqual({ access_token: expect.any(String), refresh_token: expect.stringMatching(/^[0-9a-f]{64}$/) });
    const stored = await prisma.refreshToken.findMany({ where: { userId: user.id.toString() } });
    expect(stored).toHaveLength(1);
    expect(stored[0].tokenHash).toBe(hashOpaqueToken(session.refresh_token));
    expect(stored[0].expiresAt.getTime()).toBeGreaterThan(Date.now() + 6 * 24 * 60 * 60 * 1000);
  });

  it('[POST] /sessions/refresh should rotate the tokens', async () => {
    await createUser('mary@doe.com');
    const first = await login('mary@doe.com');

    const response = await refresh(first.refresh_token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ access_token: expect.any(String), refresh_token: expect.any(String) });
    expect(response.body.refresh_token).not.toBe(first.refresh_token);
    expect((await getMe(response.body.access_token)).status).toBe(200);

    // O novo refresh token também funciona, e assim por diante
    expect((await refresh(response.body.refresh_token)).status).toBe(200);
  });

  it('[POST] /sessions/refresh should end every session when a used refresh token is reused', async () => {
    const user = await createUser('reuse@doe.com');
    const stolen = await login('reuse@doe.com');
    const otherDevice = await login('reuse@doe.com');

    const legit = await refresh(stolen.refresh_token);
    const reuse = await refresh(stolen.refresh_token);

    expect(reuse.status).toBe(401);
    expect(reuse.body.message).toBe('Sessão inválida ou expirada. Faça login novamente.');
    expect((await refresh(legit.body.refresh_token)).status).toBe(401);
    expect((await refresh(otherDevice.refresh_token)).status).toBe(401);
    expect((await getMe(legit.body.access_token)).status).toBe(401);
    expect(await prisma.refreshToken.count({ where: { userId: user.id.toString() } })).toBe(0);
  });

  it('[POST] /sessions/refresh should reject refresh tokens after logout-all or a password change', async () => {
    await createUser('revoked@doe.com');
    const a = await login('revoked@doe.com');
    const b = await login('revoked@doe.com');

    await request(app).post('/me/logout-all').set('Authorization', `Bearer ${a.access_token}`).expect(204);
    expect((await refresh(a.refresh_token)).status).toBe(401);

    const c = await login('revoked@doe.com');
    const changed = await request(app)
      .patch('/me/password')
      .set('Authorization', `Bearer ${c.access_token}`)
      .send({ currentPassword: '123456', newPassword: 'new-password' })
      .expect(200);

    expect((await refresh(b.refresh_token)).status).toBe(401);
    expect((await refresh(c.refresh_token)).status).toBe(401);
    // A troca de senha devolve uma sessão nova, com refresh token válido
    expect((await refresh(changed.body.refresh_token)).status).toBe(200);
  });

  it('[POST] /sessions/refresh should reject expired tokens and deactivated users', async () => {
    const expiredUser = await createUser('expired@doe.com');
    const expired = await login('expired@doe.com');
    await prisma.refreshToken.updateMany({
      where: { userId: expiredUser.id.toString() },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const inactiveUser = await createUser('inactive@doe.com');
    const inactive = await login('inactive@doe.com');
    await prisma.user.update({ where: { id: inactiveUser.id.toString() }, data: { active: false } });

    expect((await refresh(expired.refresh_token)).status).toBe(401);
    expect((await refresh(inactive.refresh_token)).status).toBe(401);
  });

  it('[POST] /sessions/refresh should return 401 for an unknown token and 400 without a token', async () => {
    expect((await refresh('unknown-token')).status).toBe(401);
    expect((await request(app).post('/sessions/refresh').send({})).status).toBe(400);
  });
});
