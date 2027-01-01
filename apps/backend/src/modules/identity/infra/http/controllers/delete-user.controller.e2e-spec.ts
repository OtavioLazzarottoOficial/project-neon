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
let authUserId: string;

describe('Delete User (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());

    const authUser = makeUser({ name: 'Auth User', roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(authUser) });
    accessToken = await makeAccessToken(authUser);
    authUserId = authUser.id.toString();
  });

  afterAll(async () => {
    await teardown();
  });

  it('[DELETE] /users/:id should delete the user', async () => {
    const user = makeUser();
    const otherUser = makeUser();
    await prisma.user.createMany({
      data: [user, otherUser].map(PrismaUserMapper.toPrisma),
    });

    const response = await request(app).delete(`/users/${user.id.toString()}`).set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(204);
    expect(await prisma.user.findUnique({ where: { id: user.id.toString() } })).toBeNull();
    expect(await prisma.user.findUnique({ where: { id: otherUser.id.toString() } })).not.toBeNull();
  });

  it('[DELETE] /users/:id should return 404 when the user does not exist', async () => {
    const response = await request(app).delete(`/users/${randomUUID()}`).set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Resource not found');
  });

  it('[DELETE] /users/:id should return 400 when the id is not a UUID', async () => {
    const response = await request(app).delete('/users/not-a-uuid').set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(400);
    expect(response.body.errors).toHaveProperty('id');
  });

  it('[DELETE] /users/:id should not let an admin delete its own account', async () => {
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(makeUser({ roles: Roles.ADMIN })) });

    const response = await request(app).delete(`/users/${authUserId}`).set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Você não pode excluir a sua própria conta.');
    expect(await prisma.user.findUnique({ where: { id: authUserId } })).not.toBeNull();
  });
});
