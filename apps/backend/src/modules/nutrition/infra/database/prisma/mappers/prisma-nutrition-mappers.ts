import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Food } from '@/modules/nutrition/domain/enterprise/entities/food';
import { MealEntry } from '@/modules/nutrition/domain/enterprise/entities/meal-entry';
import { WaterIntake } from '@/modules/nutrition/domain/enterprise/entities/water-intake';
import {
  Prisma,
  Food as PrismaFood,
  MealEntry as PrismaMealEntry,
  WaterIntake as PrismaWaterIntake,
} from '@/generated/prisma/client';

export class PrismaFoodMapper {
  static toDomain(raw: PrismaFood) {
    return Food.create(
      {
        userId: new UniqueEntityID(raw.userId),
        name: raw.name,
        group: raw.group,
        calories: raw.calories,
        protein: raw.protein,
        carbs: raw.carbs,
        fat: raw.fat,
        serving: raw.servingName && raw.servingGrams ? { name: raw.servingName, grams: raw.servingGrams } : null,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(food: Food): Prisma.FoodUncheckedCreateInput {
    return {
      id: food.id.toString(),
      userId: food.userId.toString(),
      name: food.name,
      group: food.group,
      ...food.nutrients,
      servingName: food.serving?.name ?? null,
      servingGrams: food.serving?.grams ?? null,
      createdAt: food.createdAt,
      updatedAt: food.updatedAt,
    };
  }
}

export class PrismaMealEntryMapper {
  static toDomain(raw: PrismaMealEntry) {
    return MealEntry.create(
      {
        userId: new UniqueEntityID(raw.userId),
        date: raw.date,
        meal: raw.meal,
        foodId: raw.foodId ? new UniqueEntityID(raw.foodId) : null,
        name: raw.name,
        per100g: { calories: raw.calories, protein: raw.protein, carbs: raw.carbs, fat: raw.fat },
        grams: raw.grams,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(entry: MealEntry): Prisma.MealEntryUncheckedCreateInput {
    return {
      id: entry.id.toString(),
      userId: entry.userId.toString(),
      date: entry.date,
      meal: entry.meal,
      foodId: entry.foodId?.toString() ?? null,
      name: entry.name,
      grams: entry.grams,
      ...entry.per100g,
      createdAt: entry.createdAt,
    };
  }
}

export class PrismaWaterIntakeMapper {
  static toDomain(raw: PrismaWaterIntake) {
    return WaterIntake.create(
      { userId: new UniqueEntityID(raw.userId), date: raw.date, ml: raw.ml, createdAt: raw.createdAt },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(intake: WaterIntake): Prisma.WaterIntakeUncheckedCreateInput {
    return {
      id: intake.id.toString(),
      userId: intake.userId.toString(),
      date: intake.date,
      ml: intake.ml,
      createdAt: intake.createdAt,
    };
  }
}
