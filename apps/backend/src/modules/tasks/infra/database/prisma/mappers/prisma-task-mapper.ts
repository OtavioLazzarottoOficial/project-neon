import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Task } from '@/modules/tasks/domain/enterprise/entities/task';
import { Prisma, Task as PrismaTask } from '@/generated/prisma/client';

export class PrismaTaskMapper {
  static toDomain(raw: PrismaTask) {
    return Task.create(
      {
        userId: new UniqueEntityID(raw.userId),
        title: raw.title,
        notes: raw.notes,
        date: raw.date,
        time: raw.time,
        important: raw.important,
        weekdays: raw.weekdays,
        completedAt: raw.completedAt,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(task: Task): Prisma.TaskUncheckedCreateInput {
    return {
      id: task.id.toString(),
      userId: task.userId.toString(),
      title: task.title,
      notes: task.notes,
      date: task.date,
      time: task.time,
      important: task.important,
      weekdays: task.weekdays,
      completedAt: task.completedAt,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }
}
