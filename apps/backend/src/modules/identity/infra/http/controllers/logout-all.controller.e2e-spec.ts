import request from 'supertest';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

async function createUser(email: string) {
  const user = makeUser({ email, password: await hash('123456', 8) });
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return user;
}

async function login(email: string) {
  const response = await request(app).post('/sessions').send({ email, password: '123456' });
  return `Bearer ${response.body.access_token}`;
}

function getMe(auth: string) {
  return request(app).get('/me').set('Authorization', auth);
}

describe('Logout All (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /me/logout-all should end every session of the logged user', async () => {
    const user = await createUser('john@doe.com');
    const laptop = await login('john@doe.com');
    const phone = await login('john@doe.com');

    const response = await request(app).post('/me/logout-all').set('Authorization', laptop);

    expect(response.status).toBe(204);
    expect((await getMe(laptop)).status).toBe(401);
    expect((await getMe(phone)).status).toBe(401);

    const userOnDatabase = await prisma.user.findUnique({ where: { id: user.id.toString() } });
    expect(userOnDatabase).toMatchObject({ tokenVersion: 1, password: user.password, active: true });

    // Pode entrar de novo normalmente
    expect((await getMe(await login('john@doe.com'))).status).toBe(200);
  });

  it('[POST] /me/logout-all should not affect other users', async () => {
    await createUser('mary@doe.com');
    await createUser('other@doe.com');
    const mary = await login('mary@doe.com');
    const other = await login('other@doe.com');

    await request(app).post('/me/logout-all').set('Authorization', mary).expect(204);

    expect((await getMe(other)).status).toBe(200);
  });

  it('[POST] /me/logout-all should return 401 without a valid token', async () => {
    const noToken = await request(app).post('/me/logout-all');

    await createUser('twice@doe.com');
    const auth = await login('twice@doe.com');
    await request(app).post('/me/logout-all').set('Authorization', auth).expect(204);
    const reused = await request(app).post('/me/logout-all').set('Authorization', auth);

    expect(noToken.status).toBe(401);
    expect(reused.status).toBe(401);
  });
});
