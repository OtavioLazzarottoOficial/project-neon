import request from 'supertest';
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
  const user = makeUser(override);
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return { user, auth: `Bearer ${await makeAccessToken(user)}` };
}

describe('Edit Me (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[PUT] /me should let an EMPLOYEE edit its own name and email', async () => {
    const { user, auth } = await createUser({ name: 'John Doe', email: 'john@doe.com', roles: Roles.EMPLOYEE });

    const response = await request(app)
      .put('/me')
      .set('Authorization', auth)
      .send({ name: 'John Updated', email: 'john.updated@doe.com' });

    expect(response.status).toBe(204);

    const me = await request(app).get('/me').set('Authorization', auth);
    expect(me.body.user).toMatchObject({ name: 'John Updated', email: 'john.updated@doe.com', roles: 'EMPLOYEE' });

    const userOnDatabase = await prisma.user.findUnique({ where: { id: user.id.toString() } });
    expect(userOnDatabase).toMatchObject({
      password: user.password,
      roles: 'EMPLOYEE',
      active: true,
    });
    expect(userOnDatabase!.updatedAt).toBeInstanceOf(Date);
  });

  it('[PUT] /me should ignore role, active and id sent in the body', async () => {
    const { user, auth } = await createUser({ roles: Roles.EMPLOYEE });
    const { user: other } = await createUser({ email: 'other@doe.com' });

    await request(app)
      .put('/me')
      .set('Authorization', auth)
      .send({ name: 'Sneaky', email: 'sneaky@doe.com', roles: 'ADMIN', active: false, userId: other.id.toString() })
      .expect(204);

    const userOnDatabase = await prisma.user.findUnique({ where: { id: user.id.toString() } });
    const otherOnDatabase = await prisma.user.findUnique({ where: { id: other.id.toString() } });

    expect(userOnDatabase).toMatchObject({ name: 'Sneaky', roles: 'EMPLOYEE', active: true });
    expect(otherOnDatabase?.email).toBe('other@doe.com');
  });

  it('[PUT] /me should return 409 when the email belongs to another user', async () => {
    const { user, auth } = await createUser({ email: 'mary@doe.com' });
    await createUser({ email: 'taken@doe.com' });

    const response = await request(app)
      .put('/me')
      .set('Authorization', auth)
      .send({ name: 'Mary', email: 'taken@doe.com' });

    expect(response.status).toBe(409);
    expect((await prisma.user.findUnique({ where: { id: user.id.toString() } }))?.email).toBe('mary@doe.com');
  });

  it('[PUT] /me should return 400 for an invalid body and 401 without a token', async () => {
    const { auth } = await createUser();

    const invalid = await request(app).put('/me').set('Authorization', auth).send({ name: '', email: 'x' });
    const noToken = await request(app).put('/me').send({ name: 'John', email: 'john@doe.com' });

    expect(invalid.status).toBe(400);
    expect(invalid.body.errors).toEqual({ name: expect.any(Array), email: expect.any(Array) });
    expect(noToken.status).toBe(401);
  });
});
