import { injectable } from 'tsyringe';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';
import { PrismaRecurrenceMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-recurrence-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaRecurrencesRepository implements RecurrencesRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Recurrence | null> {
    const recurrence = await this.prisma.recurrence.findUnique({ where: { id } });
    return recurrence ? PrismaRecurrenceMapper.toDomain(recurrence) : null;
  }

  async findManyByUserId(userId: string): Promise<Recurrence[]> {
    // EXPENSE vem antes de INCOME em ordem decrescente
    const recurrences = await this.prisma.recurrence.findMany({
      where: { userId },
      orderBy: [{ type: 'desc' }, { day: 'asc' }, { description: 'asc' }],
    });
    return recurrences.map(PrismaRecurrenceMapper.toDomain);
  }

  async findDueByUserId(userId: string, today: Date): Promise<Recurrence[]> {
    const recurrences = await this.prisma.recurrence.findMany({ where: { userId, nextDate: { lte: today } } });
    return recurrences.map(PrismaRecurrenceMapper.toDomain);
  }

  async countByCategoryId(categoryId: string): Promise<number> {
    return this.prisma.recurrence.count({ where: { categoryId } });
  }

  async countByAccountId(accountId: string): Promise<number> {
    return this.prisma.recurrence.count({ where: { accountId } });
  }

  async create(recurrence: Recurrence): Promise<void> {
    await this.prisma.recurrence.create({ data: PrismaRecurrenceMapper.toPrisma(recurrence) });
  }

  async save(recurrence: Recurrence): Promise<void> {
    const { id, ...data } = PrismaRecurrenceMapper.toPrisma(recurrence);
    await this.prisma.recurrence.update({ where: { id }, data });
  }

  async delete(recurrence: Recurrence): Promise<void> {
    await this.prisma.recurrence.delete({ where: { id: recurrence.id.toString() } });
  }
}
