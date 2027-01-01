import 'reflect-metadata';
import { container } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { RedisService } from '@/infra/database/redis/redis.service';
import { RateLimitStoreFactory } from '@/infra/http/middlewares/rate-limit-store-factory';
import { registerFinanceModule } from '@/modules/finance';
import { registerFitnessModule } from '@/modules/fitness';
import { registerIdentityModule } from '@/modules/identity';
import { registerNutritionModule } from '@/modules/nutrition';
import { registerTasksModule } from '@/modules/tasks';

export { token } from '@/infra/container/token';

// Compartilhado por todos os módulos
container.registerInstance(PrismaService, new PrismaService());

// Redis (a conexão é aberta no startServer, antes de subir o servidor)
container.registerInstance(RedisService, new RedisService());
container.register(RateLimitStoreFactory, {
  useFactory: (c) => new RateLimitStoreFactory(c.resolve(RedisService)),
});

// Cada módulo registra os próprios repositórios e serviços
registerIdentityModule(container);
registerFinanceModule(container);
registerTasksModule(container);
registerFitnessModule(container);
registerNutritionModule(container);

export { container };
