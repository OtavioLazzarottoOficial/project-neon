import request from 'supertest';
import { compare } from 'bcryptjs';
import type { Express } from 'express';
import { setupE2E } from '@test/setup-e2e';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

describe('Create User (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /users should create a user', async () => {
    const response = await request(app).post('/users').send({
      name: 'John Doe',
      email: 'john@doe.com',
      password: '123456',
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        name: 'John Doe',
        email: 'john@doe.com',
        roles: 'EMPLOYEE',
        active: true,
        createdAt: expect.any(String),
      },
    });
    expect(response.body.user).not.toHaveProperty('password');

    const userOnDatabase = await prisma.user.findUnique({
      where: { email: 'john@doe.com' },
    });

    expect(userOnDatabase).toBeTruthy();
    expect(userOnDatabase!.id).toBe(response.body.user.id);
    expect(userOnDatabase!.password).not.toBe('123456');
    expect(await compare('123456', userOnDatabase!.password)).toBe(true);
  });

  it('[POST] /users should always create the user as EMPLOYEE', async () => {
    const response = await request(app).post('/users').send({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: '123456',
      roles: 'ADMIN',
    });

    expect(response.status).toBe(201);
    expect(response.body.user.roles).toBe('EMPLOYEE');
  });

  it('[POST] /users should return 409 when the email is already in use', async () => {
    const body = { name: 'Jane Doe', email: 'jane@doe.com', password: '123456' };

    await request(app).post('/users').send(body).expect(201);
    const response = await request(app).post('/users').send(body);

    expect(response.status).toBe(409);
    expect(response.body.message).toContain('jane@doe.com');
    expect(await prisma.user.count({ where: { email: 'jane@doe.com' } })).toBe(1);
  });

  it('[POST] /users should return 400 when the body is invalid', async () => {
    const response = await request(app).post('/users').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual({
      name: expect.any(Array),
      email: expect.any(Array),
      password: expect.any(Array),
    });
    expect(await prisma.user.count({ where: { email: 'not-an-email' } })).toBe(0);
  });
});
