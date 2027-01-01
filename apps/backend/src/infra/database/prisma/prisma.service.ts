import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';
import { env } from '@/infra/config/env';

export class PrismaService extends PrismaClient {
  constructor(databaseUrl: string = env.DATABASE_URL) {
    // O parâmetro ?schema= da URL é lido pelo Prisma CLI (migrations),
    // mas o adapter do pg precisa recebê-lo explicitamente.
    const schema = new URL(databaseUrl).searchParams.get('schema') ?? undefined;

    super({
      adapter: new PrismaPg({ connectionString: databaseUrl }, { schema }),
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
}
