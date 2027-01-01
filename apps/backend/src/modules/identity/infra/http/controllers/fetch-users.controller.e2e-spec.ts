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

describe('Fetch Users (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());

    const authUser = makeUser({ name: 'Zeta Auth', roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(authUser) });
    accessToken = await makeAccessToken(authUser);

    const users = Array.from({ length: 22 }, (_, i) =>
      makeUser({ name: `User ${String(i + 1).padStart(2, '0')}`, active: i % 2 === 0 }),
    );

    await prisma.user.createMany({ data: users.map(PrismaUserMapper.toPrisma) });
  });

  afterAll(async () => {
    await teardown();
  });

  it('[GET] /users should list the first page ordered by name', async () => {
    const response = await request(app).get('/users').set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.users).toHaveLength(20);
    expect(response.body.users[0]).toEqual({
      id: expect.any(String),
      name: 'User 01',
      email: expect.any(String),
      roles: 'EMPLOYEE',
      active: true,
      createdAt: expect.any(String),
    });
    expect(response.body.users[1]).toMatchObject({ name: 'User 02', active: false });
    expect(response.body.users[0]).not.toHaveProperty('password');
    // 22 "User NN" + o admin autenticado
    expect(response.body.meta).toEqual({ page: 1, perPage: 20, total: 23, totalPages: 2 });
  });

  it('[GET] /users?page=2 should list the second page', async () => {
    const response = await request(app).get('/users').set('Authorization', `Bearer ${accessToken}`).query({ page: 2 });

    expect(response.status).toBe(200);
    expect(response.body.users.map((user: { name: string }) => user.name)).toEqual(['User 21', 'User 22', 'Zeta Auth']);
    expect(response.body.meta).toMatchObject({ page: 2, totalPages: 2 });
  });

  it('[GET] /users?search= should filter by name or e-mail, ignoring case', async () => {
    await prisma.user.createMany({
      data: [
        makeUser({ name: 'Maria Busca', email: 'maria@search.test' }),
        makeUser({ name: 'Outra Pessoa', email: 'outra.BUSCA@search.test' }),
      ].map(PrismaUserMapper.toPrisma),
    });

    const response = await request(app)
      .get('/users')
      .set('Authorization', `Bearer ${accessToken}`)
      .query({ search: '  busca ' });

    expect(response.status).toBe(200);
    expect(response.body.users.map((user: { name: string }) => user.name)).toEqual(['Maria Busca', 'Outra Pessoa']);

    await prisma.user.deleteMany({ where: { email: { endsWith: '@search.test' } } });
  });

  it('[GET] /users?search= with only spaces should list everyone', async () => {
    const response = await request(app).get('/users').set('Authorization', `Bearer ${accessToken}`).query({ search: '  ' });

    expect(response.status).toBe(200);
    expect(response.body.users).toHaveLength(20);
  });

  it('[GET] /users?role=&active= should filter by role and status', async () => {
    const auth = { Authorization: `Bearer ${accessToken}` };

    const admins = await request(app).get('/users').set(auth).query({ role: 'ADMIN' });
    const inactive = await request(app).get('/users').set(auth).query({ active: 'false', page: 1 });
    const activeEmployees = await request(app).get('/users').set(auth).query({ role: 'EMPLOYEE', active: 'true' });

    expect(admins.status).toBe(200);
    expect(admins.body.users.map((user: { name: string }) => user.name)).toEqual(['Zeta Auth']);
    // Dos 22 "User NN", os de índice ímpar (User 02, 04...) são inativos
    expect(inactive.body.users).toHaveLength(11);
    expect(inactive.body.meta).toMatchObject({ total: 11, totalPages: 1 });
    expect(inactive.body.users.every((user: { active: boolean }) => !user.active)).toBe(true);
    expect(activeEmployees.body.users).toHaveLength(11);
    expect(
      activeEmployees.body.users.every((user: { active: boolean; roles: string }) => user.active && user.roles === 'EMPLOYEE'),
    ).toBe(true);
  });

  it('[GET] /users should return 400 for an invalid role or status', async () => {
    const response = await request(app)
      .get('/users')
      .set('Authorization', `Bearer ${accessToken}`)
      .query({ role: 'BOSS', active: 'yes' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toHaveProperty('role');
    expect(response.body.errors).toHaveProperty('active');
  });

  it('[GET] /users should return 400 for an invalid page', async () => {
    const response = await request(app).get('/users').set('Authorization', `Bearer ${accessToken}`).query({ page: 0 });

    expect(response.status).toBe(400);
    expect(response.body.errors).toHaveProperty('page');
  });
});
