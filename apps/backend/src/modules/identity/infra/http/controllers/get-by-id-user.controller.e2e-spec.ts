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

describe('Get User By Id (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());

    const authUser = makeUser({ name: 'Auth User', roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(authUser) });
    accessToken = await makeAccessToken(authUser);
  });

  afterAll(async () => {
    await teardown();
  });

  it('[GET] /users/:id should return the user', async () => {
    const user = makeUser({ name: 'John Doe', email: 'john@doe.com' });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });

    const response = await request(app).get(`/users/${user.id.toString()}`).set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: {
        id: user.id.toString(),
        name: 'John Doe',
        email: 'john@doe.com',
        roles: 'EMPLOYEE',
        active: true,
        createdAt: user.createdAt.toISOString(),
      },
    });
    expect(response.body.user).not.toHaveProperty('password');
  });

  it('[GET] /users/:id should return 404 when the user does not exist', async () => {
    const response = await request(app).get(`/users/${randomUUID()}`).set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Resource not found');
  });

  it('[GET] /users/:id should return 400 when the id is not a UUID', async () => {
    const response = await request(app).get('/users/not-a-uuid').set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(400);
    expect(response.body.errors).toHaveProperty('id');
  });
});
