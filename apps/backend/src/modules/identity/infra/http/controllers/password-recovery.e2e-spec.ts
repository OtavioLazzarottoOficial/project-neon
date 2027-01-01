import request from 'supertest';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import { makeUser } from '@test/identity/factories/make-user';
import { FakePasswordResetMailer } from '@test/identity/mail/fake-password-reset-mailer';
import { setupE2E } from '@test/setup-e2e';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let mailer: FakePasswordResetMailer;
let teardown: () => Promise<void>;

async function createUser(email: string, override: Parameters<typeof makeUser>[0] = {}) {
  const user = makeUser({ email, password: await hash('old-password', 8), ...override });
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return user;
}

function login(email: string, password: string) {
  return request(app).post('/sessions').send({ email, password });
}

describe('Password recovery (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, mailer, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('should send the email and reset the password with the token', async () => {
    const user = await createUser('john@doe.com');

    const forgot = await request(app).post('/password/forgot').send({ email: 'john@doe.com' });

    expect(forgot.status).toBe(202);
    const token = mailer.lastTokenSentTo('john@doe.com');
    expect(token).toBeDefined();

    const stored = await prisma.passwordResetToken.findMany({ where: { userId: user.id.toString() } });
    expect(stored).toHaveLength(1);
    expect(stored[0].tokenHash).not.toBe(token);

    const reset = await request(app).post('/password/reset').send({ token, newPassword: 'new-password' });

    expect(reset.status).toBe(204);
    expect((await login('john@doe.com', 'old-password')).status).toBe(401);
    expect((await login('john@doe.com', 'new-password')).status).toBe(200);
    expect(await prisma.passwordResetToken.count({ where: { userId: user.id.toString() } })).toBe(0);

    const reuse = await request(app).post('/password/reset').send({ token, newPassword: 'another-password' });
    expect(reuse.status).toBe(400);
    expect(reuse.body.message).toBe('O link de recuperação de senha é inválido ou expirou.');
  });

  it('should end the open sessions when the password is reset', async () => {
    await createUser('session-reset@doe.com');
    const session = await login('session-reset@doe.com', 'old-password');
    const auth = `Bearer ${session.body.access_token}`;
    expect((await request(app).get('/me').set('Authorization', auth)).status).toBe(200);

    await request(app).post('/password/forgot').send({ email: 'session-reset@doe.com' }).expect(202);
    const token = mailer.lastTokenSentTo('session-reset@doe.com');
    await request(app).post('/password/reset').send({ token, newPassword: 'new-password' }).expect(204);

    expect((await request(app).get('/me').set('Authorization', auth)).status).toBe(401);
  });

  it('should give the same answer for unknown emails and send nothing', async () => {
    const sentBefore = mailer.sent.length;

    const response = await request(app).post('/password/forgot').send({ email: 'nobody@doe.com' });

    expect(response.status).toBe(202);
    expect(response.body.message).toBe(
      'Se o e-mail estiver cadastrado, você vai receber um link para redefinir a senha.',
    );
    expect(mailer.sent.length).toBe(sentBefore);
  });

  it('should only accept the most recent token', async () => {
    await createUser('mary@doe.com');

    await request(app).post('/password/forgot').send({ email: 'mary@doe.com' }).expect(202);
    const firstToken = mailer.lastTokenSentTo('mary@doe.com');
    await request(app).post('/password/forgot').send({ email: 'mary@doe.com' }).expect(202);
    const secondToken = mailer.lastTokenSentTo('mary@doe.com');

    expect((await request(app).post('/password/reset').send({ token: firstToken, newPassword: 'new-password' })).status).toBe(400);
    expect((await request(app).post('/password/reset').send({ token: secondToken, newPassword: 'new-password' })).status).toBe(204);
  });

  it('should reject an expired token', async () => {
    const user = await createUser('jane@doe.com');

    await request(app).post('/password/forgot').send({ email: 'jane@doe.com' }).expect(202);
    const token = mailer.lastTokenSentTo('jane@doe.com');

    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id.toString() },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const response = await request(app).post('/password/reset').send({ token, newPassword: 'new-password' });

    expect(response.status).toBe(400);
    expect((await login('jane@doe.com', 'old-password')).status).toBe(200);
  });

  it('should validate the request bodies', async () => {
    const forgot = await request(app).post('/password/forgot').send({ email: 'not-an-email' });
    const reset = await request(app).post('/password/reset').send({ token: '', newPassword: '123' });

    expect(forgot.status).toBe(400);
    expect(reset.status).toBe(400);
    expect(reset.body.errors).toEqual({ token: expect.any(Array), newPassword: expect.any(Array) });
  });
});
