import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { MealEntriesRepository } from '@/modules/nutrition/domain/application/repositories/meal-entries-repository';
import { MealEntry } from '@/modules/nutrition/domain/enterprise/entities/meal-entry';
import { PrismaMealEntryMapper } from '@/modules/nutrition/infra/database/prisma/mappers/prisma-nutrition-mappers';

@injectable()
export class PrismaMealEntriesRepository implements MealEntriesRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<MealEntry | null> {
    const entry = await this.prisma.mealEntry.findUnique({ where: { id } });
    return entry ? PrismaMealEntryMapper.toDomain(entry) : null;
  }

  async findManyByDate(userId: string, date: Date): Promise<MealEntry[]> {
    const entries = await this.prisma.mealEntry.findMany({ where: { userId, date }, orderBy: { createdAt: 'asc' } });
    return entries.map(PrismaMealEntryMapper.toDomain);
  }

  async findManyBetween(userId: string, from: Date, to: Date): Promise<MealEntry[]> {
    const entries = await this.prisma.mealEntry.findMany({
      where: { userId, date: { gte: from, lte: to } },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });
    return entries.map(PrismaMealEntryMapper.toDomain);
  }

  async create(entry: MealEntry): Promise<void> {
    await this.prisma.mealEntry.create({ data: PrismaMealEntryMapper.toPrisma(entry) });
  }

  async save(entry: MealEntry): Promise<void> {
    // Só o que pode mudar: a refeição e a quantidade
    await this.prisma.mealEntry.update({ where: { id: entry.id.toString() }, data: { meal: entry.meal, grams: entry.grams } });
  }

  async delete(entry: MealEntry): Promise<void> {
    await this.prisma.mealEntry.delete({ where: { id: entry.id.toString() } });
  }
}
