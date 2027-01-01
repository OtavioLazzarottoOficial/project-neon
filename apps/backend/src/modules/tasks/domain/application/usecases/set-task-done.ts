import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';
import { TaskNotOnDateError } from '@/modules/tasks/domain/application/usecases/errors/task-not-on-date-error';
import { Task } from '@/modules/tasks/domain/enterprise/entities/task';

interface SetTaskDoneUseCaseRequest {
  userId: string;
  taskId: string;
  done: boolean;
  /** Dia marcado. Obrigatório para a que repete; a que não repete ignora. */
  date?: Date;
}

type SetTaskDoneUseCaseResponse = Either<ResourceNotFoundError | TaskNotOnDateError, { task: Task; done: boolean }>;

/** Marca ou desmarca como feita: a que não repete, de vez; a que repete, só naquele dia. */
@injectable()
export class SetTaskDoneUseCase {
  constructor(private tasksRepository: TasksRepository) {}

  async execute({ userId, taskId, done, date }: SetTaskDoneUseCaseRequest): Promise<SetTaskDoneUseCaseResponse> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task || !task.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    if (task.repeats) {
      if (!date || !task.occursOn(date)) return left(new TaskNotOnDateError());
      await this.tasksRepository.setDoneOn(task.id.toString(), date, done);
    } else {
      task.setCompleted(done);
      await this.tasksRepository.save(task);
    }

    return right({ task, done });
  }
}
