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

describe('Get Me (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[GET] /me should return the logged user', async () => {
    const user = makeUser({ name: 'John Doe', email: 'john@doe.com', roles: Roles.EMPLOYEE });
    await prisma.user.createMany({ data: [user, makeUser()].map(PrismaUserMapper.toPrisma) });

    const response = await request(app)
      .get('/me')
      .set('Authorization', `Bearer ${await makeAccessToken(user)}`);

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

  it('[GET] /me should reflect changes made after the token was issued', async () => {
    const user = makeUser({ roles: Roles.EMPLOYEE });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
    const auth = `Bearer ${await makeAccessToken(user)}`;

    await prisma.user.update({ where: { id: user.id.toString() }, data: { roles: 'ADMIN', name: 'Promoted' } });

    const response = await request(app).get('/me').set('Authorization', auth);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ name: 'Promoted', roles: 'ADMIN' });
  });

  it('[GET] /me should return 401 without a token', async () => {
    const response = await request(app).get('/me');

    expect(response.status).toBe(401);
  });
});
