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
let adminToken: string;
let employeeToken: string;
let targetId: string;

describe('Admin-only user management (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());

    const admin = makeUser({ roles: Roles.ADMIN });
    const employee = makeUser({ roles: Roles.EMPLOYEE });
    const target = makeUser({ email: 'target@doe.com' });

    await prisma.user.createMany({
      data: [admin, employee, target].map(PrismaUserMapper.toPrisma),
    });

    adminToken = await makeAccessToken(admin);
    employeeToken = await makeAccessToken(employee);
    targetId = target.id.toString();
  });

  afterAll(async () => {
    await teardown();
  });

  it('should return 403 for an EMPLOYEE on every user management route', async () => {
    const auth = `Bearer ${employeeToken}`;

    const responses = await Promise.all([
      request(app).get('/users').set('Authorization', auth),
      request(app).get(`/users/${targetId}`).set('Authorization', auth),
      request(app).put(`/users/${targetId}`).set('Authorization', auth).send({ name: 'Hacked', email: 'hacked@doe.com' }),
      request(app).delete(`/users/${targetId}`).set('Authorization', auth),
    ]);

    expect(responses.map((response) => response.status)).toEqual([403, 403, 403, 403]);

    const targetOnDatabase = await prisma.user.findUnique({ where: { id: targetId } });
    expect(targetOnDatabase?.email).toBe('target@doe.com');
  });

  it('should allow an ADMIN to manage users', async () => {
    const auth = `Bearer ${adminToken}`;

    expect((await request(app).get('/users').set('Authorization', auth)).status).toBe(200);
    expect((await request(app).get(`/users/${targetId}`).set('Authorization', auth)).status).toBe(200);
    expect(
      (await request(app).put(`/users/${targetId}`).set('Authorization', auth).send({ name: 'Target', email: 'target2@doe.com' })).status,
    ).toBe(204);
    expect((await request(app).delete(`/users/${targetId}`).set('Authorization', auth)).status).toBe(204);
  });

  it('should keep POST /users public for sign-up', async () => {
    const response = await request(app)
      .post('/users')
      .send({ name: 'New User', email: 'new@doe.com', password: '123456' });

    expect(response.status).toBe(201);
    expect(response.body.user.roles).toBe('EMPLOYEE');
  });
});
