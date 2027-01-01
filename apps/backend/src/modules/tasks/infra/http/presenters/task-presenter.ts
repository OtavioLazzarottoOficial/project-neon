import { toDayString } from '@/core/date/day';
import { Task } from '@/modules/tasks/domain/enterprise/entities/task';

export class TaskPresenter {
  /** `done`: feita no dia mostrado (a que não repete: feita de vez). */
  static toHTTP(task: Task, done = task.completedAt !== null) {
    return {
      id: task.id.toString(),
      title: task.title,
      notes: task.notes,
      date: toDayString(task.date),
      time: task.time,
      important: task.important,
      weekdays: task.weekdays,
      repeats: task.repeats,
      done,
      createdAt: task.createdAt,
    };
  }
}
