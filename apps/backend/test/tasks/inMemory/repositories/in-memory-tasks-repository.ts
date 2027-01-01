import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';
import { Task } from '@/modules/tasks/domain/enterprise/entities/task';

export class InMemoryTasksRepository implements TasksRepository {
  public items: Task[] = [];
  /** Dias feitos das tarefas que repetem, como "id|2026-12-29". */
  public completions = new Set<string>();

  private key(taskId: string, day: Date) {
    return `${taskId}|${day.toISOString().slice(0, 10)}`;
  }

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findForDay(userId: string, day: Date) {
    return this.items.filter((item) => item.isOwnedBy(userId) && item.occursOn(day));
  }

  async findOverdue(userId: string, day: Date) {
    return this.items
      .filter((item) => item.isOwnedBy(userId) && !item.repeats && !item.completedAt && item.date < day)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  async findDoneOn(taskIds: string[], day: Date) {
    return taskIds.filter((id) => this.completions.has(this.key(id, day)));
  }

  async setDoneOn(taskId: string, day: Date, done: boolean) {
    if (done) this.completions.add(this.key(taskId, day));
    else this.completions.delete(this.key(taskId, day));
  }

  async create(task: Task) {
    this.items.push(task);
  }

  async save(task: Task) {
    const index = this.items.findIndex((item) => item.id.equals(task.id));
    this.items[index] = task;
  }

  async delete(task: Task) {
    this.items = this.items.filter((item) => !item.id.equals(task.id));
    for (const key of this.completions) if (key.startsWith(`${task.id.toString()}|`)) this.completions.delete(key);
  }
}
