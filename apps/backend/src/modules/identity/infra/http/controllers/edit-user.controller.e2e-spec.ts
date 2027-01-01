import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;
let accessToken: string;

async function createUser(override: Parameters<typeof makeUser>[0] = {}) {
  const user = makeUser(override);
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return user;
}

describe('Edit User (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());

    const authUser = makeUser({ name: 'Auth User', roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(authUser) });
    accessToken = await makeAccessToken(authUser);
  });

  afterAll(async () => {
    await teardown();
  });

  it('[PUT] /users/:id should edit the user', async () => {
    const user = await createUser({ name: 'John Doe', email: 'john@doe.com' });

    const response = await request(app).put(`/users/${user.id.toString()}`).set('Authorization', `Bearer ${accessToken}`).send({
      name: 'John Updated',
      email: 'john.updated@doe.com',
    });

    expect(response.status).toBe(204);

    const userOnDatabase = await prisma.user.findUnique({ where: { id: user.id.toString() } });

    expect(userOnDatabase).toMatchObject({
      name: 'John Updated',
      email: 'john.updated@doe.com',
      password: user.password,
      roles: user.roles,
      active: user.active,
    });
    expect(userOnDatabase!.updatedAt).toBeInstanceOf(Date);
  });

  it('[PUT] /users/:id should return 409 when the email belongs to another user', async () => {
    const user = await createUser({ email: 'mary@doe.com' });
    await createUser({ email: 'taken@doe.com' });

    const response = await request(app).put(`/users/${user.id.toString()}`).set('Authorization', `Bearer ${accessToken}`).send({
      name: 'Mary',
      email: 'taken@doe.com',
    });

    expect(response.status).toBe(409);

    const userOnDatabase = await prisma.user.findUnique({ where: { id: user.id.toString() } });
    expect(userOnDatabase!.email).toBe('mary@doe.com');
  });

  it('[PUT] /users/:id should return 404 when the user does not exist', async () => {
    const response = await request(app).put(`/users/${randomUUID()}`).set('Authorization', `Bearer ${accessToken}`).send({
      name: 'Nobody',
      email: 'nobody@doe.com',
    });

    expect(response.status).toBe(404);
  });

  it('[PUT] /users/:id should return 400 for an invalid id or body', async () => {
    const response = await request(app).put('/users/not-a-uuid').set('Authorization', `Bearer ${accessToken}`).send({
      name: '',
      email: 'not-an-email',
    });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual({
      id: expect.any(Array),
      name: expect.any(Array),
      email: expect.any(Array),
    });
  });
});
