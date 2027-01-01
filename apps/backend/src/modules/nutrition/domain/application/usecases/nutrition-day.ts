import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { FoodsRepository } from '@/modules/nutrition/domain/application/repositories/foods-repository';
import { MealEntriesRepository } from '@/modules/nutrition/domain/application/repositories/meal-entries-repository';
import { NutritionGoalsRepository } from '@/modules/nutrition/domain/application/repositories/nutrition-goals-repository';
import { WaterIntakesRepository } from '@/modules/nutrition/domain/application/repositories/water-intakes-repository';
import { InvalidFoodError } from '@/modules/nutrition/domain/application/usecases/errors/invalid-food-error';
import { Meal } from '@/modules/nutrition/domain/enterprise/entities/meal';
import { Nutrients, roundNutrients, sumNutrients } from '@/modules/nutrition/domain/enterprise/entities/nutrients';
import { MealEntry } from '@/modules/nutrition/domain/enterprise/entities/meal-entry';
import { NutritionGoals } from '@/modules/nutrition/domain/enterprise/entities/nutrition-goals';
import { WaterIntake } from '@/modules/nutrition/domain/enterprise/entities/water-intake';

export interface NutritionDay {
  date: Date;
  entries: MealEntry[];
  water: WaterIntake[];
  goals: NutritionGoals;
}

/** O dia: o que foi comido em cada refeição, a água e as metas (os totais saem no presenter). */
@injectable()
export class GetNutritionDayUseCase {
  constructor(
    private mealEntriesRepository: MealEntriesRepository,
    private waterIntakesRepository: WaterIntakesRepository,
    private nutritionGoalsRepository: NutritionGoalsRepository,
  ) {}

  async execute({ userId, date }: { userId: string; date: Date }): Promise<Either<never, NutritionDay>> {
    const [entries, water, goals] = await Promise.all([
      this.mealEntriesRepository.findManyByDate(userId, date),
      this.waterIntakesRepository.findManyByDate(userId, date),
      this.nutritionGoalsRepository.findByUserId(userId),
    ]);
    return right({ date, entries, water, goals });
  }
}

/** Registra um alimento da lista numa refeição, copiando nome e valores de 100 g. */
@injectable()
export class AddMealEntryUseCase {
  constructor(
    private foodsRepository: FoodsRepository,
    private mealEntriesRepository: MealEntriesRepository,
  ) {}

  async execute({
    userId,
    foodId,
    date,
    meal,
    grams,
  }: {
    userId: string;
    foodId: string;
    date: Date;
    meal: Meal;
    grams: number;
  }): Promise<Either<InvalidFoodError, { entry: MealEntry }>> {
    const food = await this.foodsRepository.findById(foodId);
    if (!food || !food.isOwnedBy(userId)) return left(new InvalidFoodError());

    const entry = MealEntry.create({
      userId: new UniqueEntityID(userId),
      date,
      meal,
      foodId: food.id,
      name: food.name,
      per100g: food.nutrients,
      grams,
    });
    await this.mealEntriesRepository.create(entry);
    return right({ entry });
  }
}

/** Troca a quantidade ou a refeição (só os campos enviados). */
@injectable()
export class EditMealEntryUseCase {
  constructor(private mealEntriesRepository: MealEntriesRepository) {}

  async execute({
    userId,
    entryId,
    ...data
  }: {
    userId: string;
    entryId: string;
    meal?: Meal;
    grams?: number;
  }): Promise<Either<ResourceNotFoundError, { entry: MealEntry }>> {
    const entry = await this.mealEntriesRepository.findById(entryId);
    if (!entry || !entry.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    entry.update(data);
    await this.mealEntriesRepository.save(entry);
    return right({ entry });
  }
}

@injectable()
export class DeleteMealEntryUseCase {
  constructor(private mealEntriesRepository: MealEntriesRepository) {}

  async execute({ userId, entryId }: { userId: string; entryId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const entry = await this.mealEntriesRepository.findById(entryId);
    if (!entry || !entry.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    await this.mealEntriesRepository.delete(entry);
    return right(null);
  }
}

/** Metas do dia (todas juntas; null tira a meta). */
@injectable()
export class SetNutritionGoalsUseCase {
  constructor(private nutritionGoalsRepository: NutritionGoalsRepository) {}

  async execute({ userId, goals }: { userId: string; goals: NutritionGoals }): Promise<Either<never, { goals: NutritionGoals }>> {
    await this.nutritionGoalsRepository.save(userId, goals);
    return right({ goals });
  }
}

@injectable()
export class AddWaterIntakeUseCase {
  constructor(private waterIntakesRepository: WaterIntakesRepository) {}

  async execute({ userId, date, ml }: { userId: string; date: Date; ml: number }): Promise<Either<never, { intake: WaterIntake }>> {
    const intake = WaterIntake.create({ userId: new UniqueEntityID(userId), date, ml });
    await this.waterIntakesRepository.create(intake);
    return right({ intake });
  }
}

@injectable()
export class DeleteWaterIntakeUseCase {
  constructor(private waterIntakesRepository: WaterIntakesRepository) {}

  async execute({ userId, intakeId }: { userId: string; intakeId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const intake = await this.waterIntakesRepository.findById(intakeId);
    if (!intake || !intake.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    await this.waterIntakesRepository.delete(intake);
    return right(null);
  }
}

export interface NutritionHistoryDay {
  date: Date;
  /** Somados sem arredondar e arredondados no fim. */
  totals: Nutrients;
  /** Quantos alimentos foram registrados (0 = dia sem registro). */
  entries: number;
  waterMl: number;
}

/** Totais de cada dia do período (todos os dias, mesmo sem registro) e as metas, para o histórico. */
@injectable()
export class GetNutritionHistoryUseCase {
  constructor(
    private mealEntriesRepository: MealEntriesRepository,
    private waterIntakesRepository: WaterIntakesRepository,
    private nutritionGoalsRepository: NutritionGoalsRepository,
  ) {}

  async execute({
    userId,
    from,
    to,
  }: {
    userId: string;
    from: Date;
    to: Date;
  }): Promise<Either<never, { days: NutritionHistoryDay[]; goals: NutritionGoals }>> {
    const [entries, water, goals] = await Promise.all([
      this.mealEntriesRepository.findManyBetween(userId, from, to),
      this.waterIntakesRepository.sumByDayBetween(userId, from, to),
      this.nutritionGoalsRepository.findByUserId(userId),
    ]);

    const days: NutritionHistoryDay[] = [];
    for (let day = new Date(from); day <= to; day = new Date(day.getTime() + 86_400_000)) {
      const time = day.getTime();
      const ofDay = entries.filter((entry) => entry.date.getTime() === time);
      days.push({
        date: day,
        totals: roundNutrients(sumNutrients(ofDay.map((entry) => entry.nutrients))),
        entries: ofDay.length,
        waterMl: water.find((item) => item.date.getTime() === time)?.ml ?? 0,
      });
    }
    return right({ days, goals });
  }
}
