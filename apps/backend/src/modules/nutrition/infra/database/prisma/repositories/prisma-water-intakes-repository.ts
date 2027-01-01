import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { WaterIntakesRepository } from '@/modules/nutrition/domain/application/repositories/water-intakes-repository';
import { WaterIntake } from '@/modules/nutrition/domain/enterprise/entities/water-intake';
import { PrismaWaterIntakeMapper } from '@/modules/nutrition/infra/database/prisma/mappers/prisma-nutrition-mappers';

@injectable()
export class PrismaWaterIntakesRepository implements WaterIntakesRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<WaterIntake | null> {
    const intake = await this.prisma.waterIntake.findUnique({ where: { id } });
    return intake ? PrismaWaterIntakeMapper.toDomain(intake) : null;
  }

  async findManyByDate(userId: string, date: Date): Promise<WaterIntake[]> {
    const intakes = await this.prisma.waterIntake.findMany({ where: { userId, date }, orderBy: { createdAt: 'asc' } });
    return intakes.map(PrismaWaterIntakeMapper.toDomain);
  }

  async sumByDayBetween(userId: string, from: Date, to: Date): Promise<{ date: Date; ml: number }[]> {
    const groups = await this.prisma.waterIntake.groupBy({
      by: ['date'],
      where: { userId, date: { gte: from, lte: to } },
      _sum: { ml: true },
    });
    return groups.map((group) => ({ date: group.date, ml: group._sum.ml ?? 0 }));
  }

  async create(intake: WaterIntake): Promise<void> {
    await this.prisma.waterIntake.create({ data: PrismaWaterIntakeMapper.toPrisma(intake) });
  }

  async delete(intake: WaterIntake): Promise<void> {
    await this.prisma.waterIntake.delete({ where: { id: intake.id.toString() } });
  }
}
