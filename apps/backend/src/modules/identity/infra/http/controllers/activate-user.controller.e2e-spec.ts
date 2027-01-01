import { randomUUID } from 'node:crypto';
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
let adminAuth: string;

describe('Activate User (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());

    const admin = makeUser({ roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(admin) });
    adminAuth = `Bearer ${await makeAccessToken(admin)}`;
  });

  afterAll(async () => {
    await teardown();
  });

  it('[PATCH] /users/:id/activate should activate the user and allow login', async () => {
    const user = makeUser({
      email: 'inactive@doe.com',
      password: await hash('123456', 8),
      active: false,
    });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });

    const loginBefore = await request(app).post('/sessions').send({ email: 'inactive@doe.com', password: '123456' });
    expect(loginBefore.status).toBe(401);

    const response = await request(app)
      .patch(`/users/${user.id.toString()}/activate`)
      .set('Authorization', adminAuth);

    expect(response.status).toBe(204);

    const userOnDatabase = await prisma.user.findUnique({ where: { id: user.id.toString() } });
    expect(userOnDatabase?.active).toBe(true);
    expect(userOnDatabase?.updatedAt).toBeInstanceOf(Date);

    const loginAfter = await request(app).post('/sessions').send({ email: 'inactive@doe.com', password: '123456' });
    expect(loginAfter.status).toBe(200);
  });

  it('[PATCH] /users/:id/activate should return 404, 400 and 403 when appropriate', async () => {
    const employee = makeUser({ roles: Roles.EMPLOYEE });
    const inactive = makeUser({ active: false });
    await prisma.user.createMany({ data: [employee, inactive].map(PrismaUserMapper.toPrisma) });
    const employeeAuth = `Bearer ${await makeAccessToken(employee)}`;

    const notFound = await request(app).patch(`/users/${randomUUID()}/activate`).set('Authorization', adminAuth);
    const invalid = await request(app).patch('/users/not-a-uuid/activate').set('Authorization', adminAuth);
    const forbidden = await request(app)
      .patch(`/users/${inactive.id.toString()}/activate`)
      .set('Authorization', employeeAuth);

    expect(notFound.status).toBe(404);
    expect(invalid.status).toBe(400);
    expect(forbidden.status).toBe(403);
    expect((await prisma.user.findUnique({ where: { id: inactive.id.toString() } }))?.active).toBe(false);
  });
});
