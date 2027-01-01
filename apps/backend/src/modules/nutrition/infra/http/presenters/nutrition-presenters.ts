import { toDayString } from '@/core/date/day';
import { NutritionDay } from '@/modules/nutrition/domain/application/usecases/nutrition-day';
import { Food } from '@/modules/nutrition/domain/enterprise/entities/food';
import { MealEntry } from '@/modules/nutrition/domain/enterprise/entities/meal-entry';
import { roundNutrients, sumNutrients } from '@/modules/nutrition/domain/enterprise/entities/nutrients';
import { WaterIntake } from '@/modules/nutrition/domain/enterprise/entities/water-intake';

export class FoodPresenter {
  static toHTTP(food: Food) {
    return {
      id: food.id.toString(),
      name: food.name,
      group: food.group,
      ...food.nutrients,
      serving: food.serving,
    };
  }
}

export class MealEntryPresenter {
  static toHTTP(entry: MealEntry) {
    return {
      id: entry.id.toString(),
      date: toDayString(entry.date),
      meal: entry.meal,
      foodId: entry.foodId?.toString() ?? null,
      name: entry.name,
      grams: entry.grams,
      /** Valores de 100 g (para recalcular ao trocar a quantidade). */
      per100g: entry.per100g,
      /** Valores da quantidade comida. */
      ...roundNutrients(entry.nutrients),
    };
  }
}

export class WaterIntakePresenter {
  static toHTTP(intake: WaterIntake) {
    return { id: intake.id.toString(), ml: intake.ml };
  }
}

export class NutritionDayPresenter {
  static toHTTP({ date, entries, water, goals }: NutritionDay) {
    return {
      date: toDayString(date),
      entries: entries.map(MealEntryPresenter.toHTTP),
      // Soma sem arredondar e arredonda no fim, para não acumular erro
      totals: roundNutrients(sumNutrients(entries.map((entry) => entry.nutrients))),
      water: { totalMl: water.reduce((total, intake) => total + intake.ml, 0), intakes: water.map(WaterIntakePresenter.toHTTP) },
      goals,
    };
  }
}
