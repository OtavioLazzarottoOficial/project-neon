import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';
import { Task } from '@/modules/tasks/domain/enterprise/entities/task';

export interface DayTask {
  task: Task;
  /** Feita naquele dia (a que não repete: feita de vez). */
  done: boolean;
}

/** Importantes primeiro; depois por horário (sem horário no fim); depois pela criação. */
export function compareTasks(a: Task, b: Task) {
  if (a.important !== b.important) return a.important ? -1 : 1;
  if (a.time !== b.time) {
    if (a.time === null) return 1;
    if (b.time === null) return -1;
    return a.time.localeCompare(b.time);
  }
  return a.createdAt.getTime() - b.createdAt.getTime();
}

/**
 * Tarefas de um dia e, junto, as atrasadas: as que não repetem, de antes do dia, ainda não feitas.
 * O frontend mostra as atrasadas só no dia de hoje.
 */
@injectable()
export class FetchDayTasksUseCase {
  constructor(private tasksRepository: TasksRepository) {}

  async execute({ userId, day }: { userId: string; day: Date }): Promise<Either<never, { tasks: DayTask[]; overdue: Task[] }>> {
    const [tasks, overdue] = await Promise.all([
      this.tasksRepository.findForDay(userId, day),
      this.tasksRepository.findOverdue(userId, day),
    ]);

    const repeating = tasks.filter((task) => task.repeats).map((task) => task.id.toString());
    const doneOnDay = new Set(repeating.length > 0 ? await this.tasksRepository.findDoneOn(repeating, day) : []);

    return right({
      tasks: tasks
        .sort(compareTasks)
        .map((task) => ({ task, done: task.repeats ? doneOnDay.has(task.id.toString()) : task.completedAt !== null })),
      overdue,
    });
  }
}
