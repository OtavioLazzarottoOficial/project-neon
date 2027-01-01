import request from 'supertest';
import { hash } from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Express } from 'express';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

describe('Authenticate (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /sessions should authenticate and return a JWT', async () => {
    const user = makeUser({
      email: 'john@doe.com',
      password: await hash('123456', 8),
      roles: Roles.ADMIN,
    });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });

    const response = await request(app).post('/sessions').send({
      email: 'john@doe.com',
      password: '123456',
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ access_token: expect.any(String), refresh_token: expect.any(String) });

    const payload = jwt.decode(response.body.access_token, { complete: true });
    expect(payload?.header.alg).toBe('RS256');
    expect(payload?.payload).toMatchObject({ sub: user.id.toString(), role: 'ADMIN' });
  });

  it('[POST] /sessions should work with a user created through POST /users', async () => {
    await request(app)
      .post('/users')
      .send({ name: 'Jane Doe', email: 'jane@doe.com', password: '123456' })
      .expect(201);

    const response = await request(app).post('/sessions').send({
      email: 'jane@doe.com',
      password: '123456',
    });

    expect(response.status).toBe(200);
  });

  it('[POST] /sessions should return 401 for a wrong password', async () => {
    const user = makeUser({ email: 'mary@doe.com', password: await hash('123456', 8) });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });

    const response = await request(app).post('/sessions').send({
      email: 'mary@doe.com',
      password: 'wrong-password',
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Credentials are not valid');
  });

  it('[POST] /sessions should return 401 for an unknown email', async () => {
    const response = await request(app).post('/sessions').send({
      email: 'nobody@doe.com',
      password: '123456',
    });

    expect(response.status).toBe(401);
  });

  it('[POST] /sessions should return 401 for an inactive user', async () => {
    const user = makeUser({
      email: 'inactive@doe.com',
      password: await hash('123456', 8),
      active: false,
    });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });

    const response = await request(app).post('/sessions').send({
      email: 'inactive@doe.com',
      password: '123456',
    });

    expect(response.status).toBe(401);
  });

  it('[POST] /sessions should return 400 for an invalid body', async () => {
    const response = await request(app).post('/sessions').send({ email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toHaveProperty('email');
    expect(response.body.errors).toHaveProperty('password');
  });
});
