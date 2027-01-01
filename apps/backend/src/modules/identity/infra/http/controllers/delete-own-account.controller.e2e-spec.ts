import request from 'supertest';
import { hash } from 'bcryptjs';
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

async function createUser(override: Parameters<typeof makeUser>[0] = {}) {
  const user = makeUser({ password: await hash('123456', 8), ...override });
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return { user, auth: `Bearer ${await makeAccessToken(user)}` };
}

async function exists(id: string) {
  return (await prisma.user.findUnique({ where: { id } })) !== null;
}

describe('Delete Own Account (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  it('[DELETE] /me should delete the own account and cut its access', async () => {
    const { user, auth } = await createUser({ roles: Roles.EMPLOYEE });
    const { user: other } = await createUser();

    const response = await request(app).delete('/me').set('Authorization', auth).send({ password: '123456' });

    expect(response.status).toBe(204);
    expect(await exists(user.id.toString())).toBe(false);
    expect(await exists(other.id.toString())).toBe(true);
    expect((await request(app).get('/me').set('Authorization', auth)).status).toBe(401);
  });

  it('[DELETE] /me should return 400 and keep the account when the password is wrong or missing', async () => {
    const { user, auth } = await createUser();

    const wrong = await request(app).delete('/me').set('Authorization', auth).send({ password: 'wrong-password' });
    const missing = await request(app).delete('/me').set('Authorization', auth);

    expect(wrong.status).toBe(400);
    expect(wrong.body.message).toBe('A senha atual está incorreta.');
    expect(missing.status).toBe(400);
    expect(missing.body.errors).toHaveProperty('password');
    expect(await exists(user.id.toString())).toBe(true);
  });

  it('[DELETE] /me should let an admin leave when another active admin exists', async () => {
    const { user: admin, auth } = await createUser({ roles: Roles.ADMIN });
    await createUser({ roles: Roles.ADMIN });

    const response = await request(app).delete('/me').set('Authorization', auth).send({ password: '123456' });

    expect(response.status).toBe(204);
    expect(await exists(admin.id.toString())).toBe(false);
  });

  it('[DELETE] /me should not let the last active admin delete its own account', async () => {
    const { user: admin, auth } = await createUser({ roles: Roles.ADMIN });
    await createUser({ roles: Roles.EMPLOYEE });

    const response = await request(app).delete('/me').set('Authorization', auth).send({ password: '123456' });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('O sistema precisa manter pelo menos um administrador ativo.');
    expect(await exists(admin.id.toString())).toBe(true);
  });

  it('[DELETE] /me should return 401 without a token', async () => {
    const response = await request(app).delete('/me').send({ password: '123456' });

    expect(response.status).toBe(401);
  });
});
