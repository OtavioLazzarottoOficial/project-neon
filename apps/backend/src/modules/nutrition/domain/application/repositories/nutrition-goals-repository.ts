import { NutritionGoals } from '@/modules/nutrition/domain/enterprise/entities/nutrition-goals';

export abstract class NutritionGoalsRepository {
  /** Metas do usuário; sem nenhuma salva, todas null. */
  abstract findByUserId(userId: string): Promise<NutritionGoals>;
  abstract save(userId: string, goals: NutritionGoals): Promise<void>;
}
