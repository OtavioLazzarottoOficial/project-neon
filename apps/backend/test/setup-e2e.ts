import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { execSync } from 'node:child_process';
import { FakePasswordResetMailer } from '@test/identity/mail/fake-password-reset-mailer';
import { PasswordResetMailer } from '@/modules/identity/domain/application/mail/password-reset-mailer';
import { container, token } from '@/infra/container';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { RedisService } from '@/infra/database/redis/redis.service';
import { RateLimitStoreFactory } from '@/infra/http/middlewares/rate-limit-store-factory';
import { createApp } from '@/infra/http/app';

export async function setupE2E() {
  const schemaId = `test_${randomUUID().replace(/-/g, '').slice(0, 20)}`;

  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set('schema', schemaId);
  const databaseUrl = url.toString();

  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
    },
  });

  const prisma = new PrismaService(databaseUrl);

  // Substitui o PrismaService do container pelo do schema de teste.
  // Precisa acontecer antes do createApp(), que resolve os controllers.
  container.registerInstance(PrismaService, prisma);

  // Nos testes, os e-mails ficam em memória em vez de ir para o SMTP
  const mailer = new FakePasswordResetMailer();
  container.registerInstance(token(PasswordResetMailer), mailer);

  // Contadores do rate limit no Redis, com um prefixo só deste arquivo de teste
  const redis = container.resolve(RedisService);
  await redis.connect();
  const rateLimitPrefix = `test:${schemaId}:`;

  /** Registra contadores novos (zerados). Vale para os apps criados depois. */
  const useFreshRateLimits = () => {
    container.registerInstance(
      RateLimitStoreFactory,
      new RateLimitStoreFactory(redis, `${rateLimitPrefix}${randomUUID()}:`),
    );
  };
  useFreshRateLimits();

  const app = createApp();

  const teardown = async () => {
    await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaId}" CASCADE`);
    await prisma.$disconnect();
    await redis.deleteByPrefix(rateLimitPrefix);
    await redis.disconnect();
  };

  return {
    app,
    prisma,
    mailer,
    redis,
    useFreshRateLimits,
    schemaId,
    teardown,
  };
}
