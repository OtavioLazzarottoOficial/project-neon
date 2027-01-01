import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';
import { Task, TaskData } from '@/modules/tasks/domain/enterprise/entities/task';

type EditTaskUseCaseRequest = TaskData & { userId: string; taskId: string };

@injectable()
export class EditTaskUseCase {
  constructor(private tasksRepository: TasksRepository) {}

  async execute({ userId, taskId, ...data }: EditTaskUseCaseRequest): Promise<Either<ResourceNotFoundError, { task: Task }>> {
    const task = await this.tasksRepository.findById(taskId);
    // Tarefa de outro usuário é tratada como inexistente
    if (!task || !task.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    task.update(data);
    await this.tasksRepository.save(task);

    return right({ task });
  }
}
