import { Task } from '@/modules/tasks/domain/enterprise/entities/task';

export abstract class TasksRepository {
  abstract findById(id: string): Promise<Task | null>;
  /** Tarefas que aparecem no dia: as daquele dia e as que repetem naquele dia da semana (já começadas). */
  abstract findForDay(userId: string, day: Date): Promise<Task[]>;
  /** Tarefas que não repetem, de antes de `day`, ainda não feitas; da mais antiga para a mais nova. */
  abstract findOverdue(userId: string, day: Date): Promise<Task[]>;
  /** Dentre as tarefas, os ids das que repetem e foram feitas no dia. */
  abstract findDoneOn(taskIds: string[], day: Date): Promise<string[]>;
  /** Marca ou desmarca um dia de uma tarefa que repete. */
  abstract setDoneOn(taskId: string, day: Date, done: boolean): Promise<void>;
  abstract create(task: Task): Promise<void>;
  abstract save(task: Task): Promise<void>;
  /** Apaga a tarefa e os dias em que foi feita. */
  abstract delete(task: Task): Promise<void>;
}
