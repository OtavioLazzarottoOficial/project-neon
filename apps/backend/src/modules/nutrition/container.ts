import type { DependencyContainer } from 'tsyringe';
import { token } from '@/infra/container/token';
import { FoodsRepository } from '@/modules/nutrition/domain/application/repositories/foods-repository';
import { MealEntriesRepository } from '@/modules/nutrition/domain/application/repositories/meal-entries-repository';
import { NutritionGoalsRepository } from '@/modules/nutrition/domain/application/repositories/nutrition-goals-repository';
import { WaterIntakesRepository } from '@/modules/nutrition/domain/application/repositories/water-intakes-repository';
import { PrismaFoodsRepository } from '@/modules/nutrition/infra/database/prisma/repositories/prisma-foods-repository';
import { PrismaMealEntriesRepository } from '@/modules/nutrition/infra/database/prisma/repositories/prisma-meal-entries-repository';
import { PrismaNutritionGoalsRepository } from '@/modules/nutrition/infra/database/prisma/repositories/prisma-nutrition-goals-repository';
import { PrismaWaterIntakesRepository } from '@/modules/nutrition/infra/database/prisma/repositories/prisma-water-intakes-repository';

export function registerNutritionModule(container: DependencyContainer) {
  container.registerSingleton(token(FoodsRepository), PrismaFoodsRepository);
  container.registerSingleton(token(MealEntriesRepository), PrismaMealEntriesRepository);
  container.registerSingleton(token(NutritionGoalsRepository), PrismaNutritionGoalsRepository);
  container.registerSingleton(token(WaterIntakesRepository), PrismaWaterIntakesRepository);
}
