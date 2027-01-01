import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';
import { Task, TaskData } from '@/modules/tasks/domain/enterprise/entities/task';

type CreateTaskUseCaseRequest = TaskData & { userId: string };

@injectable()
export class CreateTaskUseCase {
  constructor(private tasksRepository: TasksRepository) {}

  async execute({ userId, ...data }: CreateTaskUseCaseRequest): Promise<Either<never, { task: Task }>> {
    const task = Task.create({ userId: new UniqueEntityID(userId), ...data });
    await this.tasksRepository.create(task);
    return right({ task });
  }
}
