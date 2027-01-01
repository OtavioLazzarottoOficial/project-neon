import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { TasksRepository } from '@/modules/tasks/domain/application/repositories/tasks-repository';
import { Task } from '@/modules/tasks/domain/enterprise/entities/task';
import { PrismaTaskMapper } from '@/modules/tasks/infra/database/prisma/mappers/prisma-task-mapper';

@injectable()
export class PrismaTasksRepository implements TasksRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Task | null> {
    const task = await this.prisma.task.findUnique({ where: { id } });
    return task ? PrismaTaskMapper.toDomain(task) : null;
  }

  async findForDay(userId: string, day: Date): Promise<Task[]> {
    const tasks = await this.prisma.task.findMany({
      where: {
        userId,
        OR: [
          { date: day, weekdays: { isEmpty: true } },
          { date: { lte: day }, weekdays: { has: day.getUTCDay() } },
        ],
      },
    });
    return tasks.map(PrismaTaskMapper.toDomain);
  }

  async findOverdue(userId: string, day: Date): Promise<Task[]> {
    const tasks = await this.prisma.task.findMany({
      where: { userId, date: { lt: day }, weekdays: { isEmpty: true }, completedAt: null },
      orderBy: [{ date: 'asc' }, { time: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
    });
    return tasks.map(PrismaTaskMapper.toDomain);
  }

  async findDoneOn(taskIds: string[], day: Date): Promise<string[]> {
    const completions = await this.prisma.taskCompletion.findMany({
      where: { taskId: { in: taskIds }, date: day },
      select: { taskId: true },
    });
    return completions.map((completion) => completion.taskId);
  }

  async setDoneOn(taskId: string, day: Date, done: boolean): Promise<void> {
    if (done) {
      // O índice único (tarefa, dia) evita marcar duas vezes
      await this.prisma.taskCompletion.upsert({
        where: { taskId_date: { taskId, date: day } },
        create: { taskId, date: day },
        update: {},
      });
    } else {
      await this.prisma.taskCompletion.deleteMany({ where: { taskId, date: day } });
    }
  }

  async create(task: Task): Promise<void> {
    await this.prisma.task.create({ data: PrismaTaskMapper.toPrisma(task) });
  }

  async save(task: Task): Promise<void> {
    await this.prisma.task.update({ where: { id: task.id.toString() }, data: PrismaTaskMapper.toPrisma(task) });
  }

  async delete(task: Task): Promise<void> {
    await this.prisma.task.delete({ where: { id: task.id.toString() } });
  }
}
