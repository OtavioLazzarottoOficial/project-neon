import request from 'supertest';
import { compare, hash } from 'bcryptjs';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

async function createUser(email: string, password: string, roles = Roles.EMPLOYEE) {
  const user = makeUser({ email, password: await hash(password, 8), roles });
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return { user, auth: `Bearer ${await makeAccessToken(user)}` };
}

async function passwordHashOf(id: string) {
  return (await prisma.user.findUnique({ where: { id } }))!.password;
}

describe('Change Own Password (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[PATCH] /me/password should let an EMPLOYEE change its own password', async () => {
    const { user, auth } = await createUser('john@doe.com', 'old-password');

    const response = await request(app)
      .patch('/me/password')
      .set('Authorization', auth)
      .send({ currentPassword: 'old-password', newPassword: 'new-password' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ access_token: expect.any(String), refresh_token: expect.any(String) });
    expect(await compare('new-password', await passwordHashOf(user.id.toString()))).toBe(true);

    const oldLogin = await request(app).post('/sessions').send({ email: 'john@doe.com', password: 'old-password' });
    const newLogin = await request(app).post('/sessions').send({ email: 'john@doe.com', password: 'new-password' });

    expect(oldLogin.status).toBe(401);
    expect(newLogin.status).toBe(200);
  });

  it('[PATCH] /me/password should revoke the old tokens and keep the current session with the new one', async () => {
    const { auth: tokenUsedToChange } = await createUser('sessions@doe.com', 'old-password');
    const otherDevice = `Bearer ${(await request(app).post('/sessions').send({ email: 'sessions@doe.com', password: 'old-password' })).body.access_token}`;

    expect((await request(app).get('/me').set('Authorization', otherDevice)).status).toBe(200);

    const response = await request(app)
      .patch('/me/password')
      .set('Authorization', tokenUsedToChange)
      .send({ currentPassword: 'old-password', newPassword: 'new-password' })
      .expect(200);

    const newToken = `Bearer ${response.body.access_token}`;

    expect((await request(app).get('/me').set('Authorization', tokenUsedToChange)).status).toBe(401);
    expect((await request(app).get('/me').set('Authorization', otherDevice)).status).toBe(401);
    expect((await request(app).get('/me').set('Authorization', newToken)).status).toBe(200);

    // Um login depois da troca também gera um token válido
    const login = await request(app).post('/sessions').send({ email: 'sessions@doe.com', password: 'new-password' });
    expect((await request(app).get('/me').set('Authorization', `Bearer ${login.body.access_token}`)).status).toBe(200);
  });

  it('[PATCH] /me/password should return 400 when the current password is wrong', async () => {
    const { user, auth } = await createUser('mary@doe.com', 'old-password');
    const hashBefore = await passwordHashOf(user.id.toString());

    const response = await request(app)
      .patch('/me/password')
      .set('Authorization', auth)
      .send({ currentPassword: 'wrong-password', newPassword: 'new-password' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('A senha atual está incorreta.');
    expect(await passwordHashOf(user.id.toString())).toBe(hashBefore);
  });

  it('[PATCH] /me/password should return 400 for an invalid body', async () => {
    const { auth } = await createUser('jane@doe.com', 'old-password');

    const tooShort = await request(app)
      .patch('/me/password')
      .set('Authorization', auth)
      .send({ currentPassword: 'old-password', newPassword: '123' });
    const samePassword = await request(app)
      .patch('/me/password')
      .set('Authorization', auth)
      .send({ currentPassword: 'old-password', newPassword: 'old-password' });

    expect(tooShort.status).toBe(400);
    expect(tooShort.body.errors).toHaveProperty('newPassword');
    expect(samePassword.status).toBe(400);
    expect(samePassword.body.errors.newPassword).toContain('A nova senha precisa ser diferente da atual.');
  });

  it('[PATCH] /me/password should only change the password of the logged user', async () => {
    const { auth } = await createUser('admin@doe.com', 'admin-password', Roles.ADMIN);
    const { user: other } = await createUser('other@doe.com', 'other-password');
    const otherHashBefore = await passwordHashOf(other.id.toString());

    await request(app)
      .patch('/me/password')
      .set('Authorization', auth)
      .send({ currentPassword: 'admin-password', newPassword: 'new-admin-password', userId: other.id.toString() })
      .expect(200);

    expect(await passwordHashOf(other.id.toString())).toBe(otherHashBefore);
  });

  it('[PATCH] /me/password should return 401 without a token', async () => {
    const response = await request(app)
      .patch('/me/password')
      .send({ currentPassword: 'old-password', newPassword: 'new-password' });

    expect(response.status).toBe(401);
  });
});
