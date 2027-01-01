import { NutritionGoalsRepository } from '@/modules/nutrition/domain/application/repositories/nutrition-goals-repository';
import { NO_GOALS, NutritionGoals } from '@/modules/nutrition/domain/enterprise/entities/nutrition-goals';

export class InMemoryNutritionGoalsRepository implements NutritionGoalsRepository {
  public items = new Map<string, NutritionGoals>();

  async findByUserId(userId: string) {
    return this.items.get(userId) ?? NO_GOALS;
  }

  async save(userId: string, goals: NutritionGoals) {
    this.items.set(userId, goals);
  }
}
