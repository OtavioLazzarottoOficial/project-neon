import { randomUUID } from 'node:crypto';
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
  return user;
}

async function roleOf(id: string) {
  return (await prisma.user.findUnique({ where: { id } }))?.roles;
}

describe('Change User Role (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  it('[PATCH] /users/:id/role should promote and demote users', async () => {
    const admin = await createUser({ roles: Roles.ADMIN });
    const employee = await createUser({ roles: Roles.EMPLOYEE });
    const auth = `Bearer ${await makeAccessToken(admin)}`;

    const promote = await request(app)
      .patch(`/users/${employee.id.toString()}/role`)
      .set('Authorization', auth)
      .send({ roles: 'ADMIN' });

    expect(promote.status).toBe(204);
    expect(await roleOf(employee.id.toString())).toBe('ADMIN');

    const demote = await request(app)
      .patch(`/users/${employee.id.toString()}/role`)
      .set('Authorization', auth)
      .send({ roles: 'EMPLOYEE' });

    expect(demote.status).toBe(204);
    expect(await roleOf(employee.id.toString())).toBe('EMPLOYEE');
  });

  it('[PATCH] /users/:id/role should not let an admin change its own role', async () => {
    const admin = await createUser({ roles: Roles.ADMIN });
    await createUser({ roles: Roles.ADMIN });
    const auth = `Bearer ${await makeAccessToken(admin)}`;

    const response = await request(app)
      .patch(`/users/${admin.id.toString()}/role`)
      .set('Authorization', auth)
      .send({ roles: 'EMPLOYEE' });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Você não pode desativar nem alterar o perfil da sua própria conta.');
    expect(await roleOf(admin.id.toString())).toBe('ADMIN');
  });

  it('[PATCH] /users/:id/role should return 404, 400 and 403 when appropriate', async () => {
    const admin = await createUser({ roles: Roles.ADMIN });
    const employee = await createUser({ roles: Roles.EMPLOYEE });
    const adminAuth = `Bearer ${await makeAccessToken(admin)}`;
    const employeeAuth = `Bearer ${await makeAccessToken(employee)}`;

    const notFound = await request(app)
      .patch(`/users/${randomUUID()}/role`)
      .set('Authorization', adminAuth)
      .send({ roles: 'ADMIN' });
    const invalid = await request(app)
      .patch('/users/not-a-uuid/role')
      .set('Authorization', adminAuth)
      .send({ roles: 'SUPERUSER' });
    const forbidden = await request(app)
      .patch(`/users/${employee.id.toString()}/role`)
      .set('Authorization', employeeAuth)
      .send({ roles: 'ADMIN' });

    expect(notFound.status).toBe(404);
    expect(invalid.status).toBe(400);
    expect(invalid.body.errors).toHaveProperty('id');
    expect(invalid.body.errors).toHaveProperty('roles');
    expect(forbidden.status).toBe(403);
    expect(await roleOf(employee.id.toString())).toBe('EMPLOYEE');
  });
});
