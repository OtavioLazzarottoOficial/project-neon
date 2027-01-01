import type { DependencyContainer } from 'tsyringe';
import { token } from '@/infra/container/token';
import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';
import { PrismaTasksRepository } from '@/modules/tasks/infra/database/prisma/repositories/prisma-tasks-repository';

export function registerTasksModule(container: DependencyContainer) {
  container.registerSingleton(token(TasksRepository), PrismaTasksRepository);
}
