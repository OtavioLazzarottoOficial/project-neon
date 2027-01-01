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
let adminId: string;
let adminAuth: string;

async function activeOf(id: string) {
  return (await prisma.user.findUnique({ where: { id } }))?.active;
}

describe('Deactivate User (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());

    const admin = makeUser({ roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(admin) });
    adminId = admin.id.toString();
    adminAuth = `Bearer ${await makeAccessToken(admin)}`;
  });

  afterAll(async () => {
    await teardown();
  });

  it('[PATCH] /users/:id/deactivate should deactivate the user and cut its access', async () => {
    const otherAdmin = makeUser({ roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(otherAdmin) });
    const otherAdminAuth = `Bearer ${await makeAccessToken(otherAdmin)}`;

    expect((await request(app).get('/users').set('Authorization', otherAdminAuth)).status).toBe(200);

    const response = await request(app)
      .patch(`/users/${otherAdmin.id.toString()}/deactivate`)
      .set('Authorization', adminAuth);

    expect(response.status).toBe(204);
    expect(await activeOf(otherAdmin.id.toString())).toBe(false);

    // O token ainda está na validade, mas o usuário desativado perde o acesso na hora
    expect((await request(app).get('/users').set('Authorization', otherAdminAuth)).status).toBe(401);
  });

  it('[PATCH] /users/:id/deactivate should not let an admin deactivate its own account', async () => {
    const response = await request(app).patch(`/users/${adminId}/deactivate`).set('Authorization', adminAuth);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Você não pode desativar nem alterar o perfil da sua própria conta.');
    expect(await activeOf(adminId)).toBe(true);
  });

  it('[PATCH] /users/:id/deactivate should return 404, 400 and 403 when appropriate', async () => {
    const employee = makeUser({ roles: Roles.EMPLOYEE });
    const target = makeUser();
    await prisma.user.createMany({ data: [employee, target].map(PrismaUserMapper.toPrisma) });
    const employeeAuth = `Bearer ${await makeAccessToken(employee)}`;

    const notFound = await request(app).patch(`/users/${randomUUID()}/deactivate`).set('Authorization', adminAuth);
    const invalid = await request(app).patch('/users/not-a-uuid/deactivate').set('Authorization', adminAuth);
    const forbidden = await request(app)
      .patch(`/users/${target.id.toString()}/deactivate`)
      .set('Authorization', employeeAuth);

    expect(notFound.status).toBe(404);
    expect(invalid.status).toBe(400);
    expect(forbidden.status).toBe(403);
    expect(await activeOf(target.id.toString())).toBe(true);
  });
});
