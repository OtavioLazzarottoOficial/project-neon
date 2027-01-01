import request from 'supertest';
import jwt from 'jsonwebtoken';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { jwtPrivateKey } from '@/modules/identity/infra/auth/jwt-keys';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

describe('Ensure Authenticated (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('should return 401 without a token', async () => {
    const response = await request(app).get('/users');

    expect(response.status).toBe(401);
  });

  it('should return 401 with a malformed or tampered token', async () => {
    const user = makeUser();
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
    const token = await makeAccessToken(user);
    const tampered = token.slice(0, -2) + (token.endsWith('aa') ? 'bb' : 'aa');

    expect((await request(app).get('/users').set('Authorization', 'Bearer abc')).status).toBe(401);
    expect((await request(app).get('/users').set('Authorization', `Bearer ${tampered}`)).status).toBe(401);
    expect((await request(app).get('/users').set('Authorization', token)).status).toBe(401);
  });

  it('should return 401 with an expired token', async () => {
    const user = makeUser();
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
    const expired = jwt.sign(
      { sub: user.id.toString(), ver: 0, exp: Math.floor(Date.now() / 1000) - 60 },
      jwtPrivateKey,
      { algorithm: 'RS256' },
    );

    const response = await request(app).get('/users').set('Authorization', `Bearer ${expired}`);

    expect(response.status).toBe(401);
  });

  it('should return 401 when the token version is outdated or missing', async () => {
    const user = makeUser();
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
    const oldToken = await makeAccessToken(user);
    const withoutVersion = jwt.sign({ sub: user.id.toString() }, jwtPrivateKey, { algorithm: 'RS256', expiresIn: '1h' });

    // Simula uma revogação feita direto no banco (ex.: troca de senha)
    await prisma.user.update({ where: { id: user.id.toString() }, data: { tokenVersion: { increment: 1 } } });
    user.revokeTokens();
    const currentToken = await makeAccessToken(user);

    expect((await request(app).get('/me').set('Authorization', `Bearer ${oldToken}`)).status).toBe(401);
    expect((await request(app).get('/me').set('Authorization', `Bearer ${withoutVersion}`)).status).toBe(401);
    expect((await request(app).get('/me').set('Authorization', `Bearer ${currentToken}`)).status).toBe(200);
  });

  it('should return 401 when the user was deleted or deactivated', async () => {
    const deleted = makeUser();
    const inactive = makeUser({ active: false });
    const deletedToken = await makeAccessToken(deleted);
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(inactive) });
    const inactiveToken = await makeAccessToken(inactive);

    expect((await request(app).get('/users').set('Authorization', `Bearer ${deletedToken}`)).status).toBe(401);
    expect((await request(app).get('/users').set('Authorization', `Bearer ${inactiveToken}`)).status).toBe(401);
  });

  it('should protect every private user route', async () => {
    const id = '00000000-0000-0000-0000-000000000000';

    expect((await request(app).get('/users')).status).toBe(401);
    expect((await request(app).get(`/users/${id}`)).status).toBe(401);
    expect((await request(app).put(`/users/${id}`).send({ name: 'x', email: 'x@x.com' })).status).toBe(401);
    expect((await request(app).delete(`/users/${id}`)).status).toBe(401);
  });

  it('should allow a valid token', async () => {
    const user = makeUser({ roles: Roles.ADMIN });
    await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
    const token = await makeAccessToken(user);

    const response = await request(app).get('/users').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });
});
