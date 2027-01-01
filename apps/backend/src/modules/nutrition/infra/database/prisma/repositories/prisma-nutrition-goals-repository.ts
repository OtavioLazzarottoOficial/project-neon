import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { NutritionGoalsRepository } from '@/modules/nutrition/domain/application/repositories/nutrition-goals-repository';
import { NO_GOALS, NutritionGoals } from '@/modules/nutrition/domain/enterprise/entities/nutrition-goals';

@injectable()
export class PrismaNutritionGoalsRepository implements NutritionGoalsRepository {
  constructor(private prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<NutritionGoals> {
    const goals = await this.prisma.nutritionGoals.findUnique({ where: { userId } });
    if (!goals) return NO_GOALS;
    const { calories, protein, carbs, fat, waterMl } = goals;
    return { calories, protein, carbs, fat, waterMl };
  }

  async save(userId: string, goals: NutritionGoals): Promise<void> {
    await this.prisma.nutritionGoals.upsert({ where: { userId }, create: { userId, ...goals }, update: goals });
  }
}
