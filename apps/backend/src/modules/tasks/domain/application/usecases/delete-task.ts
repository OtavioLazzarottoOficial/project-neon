import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';

/** Apaga a tarefa; se repete, some de todos os dias, com o histórico. */
@injectable()
export class DeleteTaskUseCase {
  constructor(private tasksRepository: TasksRepository) {}

  async execute({ userId, taskId }: { userId: string; taskId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task || !task.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    await this.tasksRepository.delete(task);
    return right(null);
  }
}
