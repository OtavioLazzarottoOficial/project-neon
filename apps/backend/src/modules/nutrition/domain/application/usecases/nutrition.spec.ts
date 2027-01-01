import { InMemoryFoodsRepository } from '@test/nutrition/inMemory/repositories/in-memory-foods-repository';
import { InMemoryMealEntriesRepository } from '@test/nutrition/inMemory/repositories/in-memory-meal-entries-repository';
import { InMemoryNutritionGoalsRepository } from '@test/nutrition/inMemory/repositories/in-memory-nutrition-goals-repository';
import { InMemoryWaterIntakesRepository } from '@test/nutrition/inMemory/repositories/in-memory-water-intakes-repository';
import { parseDay } from '@/core/date/day';
import { FoodAlreadyExistsError } from '@/modules/nutrition/domain/application/usecases/errors/food-already-exists-error';
import { InvalidFoodError } from '@/modules/nutrition/domain/application/usecases/errors/invalid-food-error';
import {
  CreateFoodUseCase,
  DeleteFoodUseCase,
  EditFoodUseCase,
  FetchFoodsUseCase,
} from '@/modules/nutrition/domain/application/usecases/foods';
import {
  AddMealEntryUseCase,
  AddWaterIntakeUseCase,
  EditMealEntryUseCase,
  GetNutritionDayUseCase,
  GetNutritionHistoryUseCase,
} from '@/modules/nutrition/domain/application/usecases/nutrition-day';
import { DEFAULT_FOODS } from '@/modules/nutrition/domain/application/utils/default-foods';
import { FoodData } from '@/modules/nutrition/domain/enterprise/entities/food';
import { roundNutrients, sumNutrients } from '@/modules/nutrition/domain/enterprise/entities/nutrients';

let foods: InMemoryFoodsRepository;
let entries: InMemoryMealEntriesRepository;
let water: InMemoryWaterIntakesRepository;
let goals: InMemoryNutritionGoalsRepository;

const rice: FoodData = { name: 'Arroz', group: 'CARBS', calories: 128.3, protein: 2.5, carbs: 28.1, fat: 0.2, serving: null };
const day = parseDay('2026-12-29');

async function createFood(userId: string, data: FoodData = rice) {
  const result = await new CreateFoodUseCase(foods).execute({ userId, ...data });
  if (result.isLeft()) throw result.value;
  return result.value.food;
}

describe('Nutrition', () => {
  beforeEach(() => {
    foods = new InMemoryFoodsRepository();
    entries = new InMemoryMealEntriesRepository();
    water = new InMemoryWaterIntakesRepository();
    goals = new InMemoryNutritionGoalsRepository();
  });

  it('should create the default food list once, on the first access', async () => {
    const fetch = new FetchFoodsUseCase(foods);
    const first = await fetch.execute({ userId: 'user-1' });
    await fetch.execute({ userId: 'user-1' });

    expect(first.value.foods).toHaveLength(DEFAULT_FOODS.length);
    expect(foods.items).toHaveLength(DEFAULT_FOODS.length);
    // Valores por 100 g plausíveis: macros no máximo 100 g, e 4/4/9 kcal por grama perto das calorias
    for (const food of DEFAULT_FOODS) {
      expect(food.protein + food.carbs + food.fat).toBeLessThanOrEqual(100.1);
      const estimate = food.protein * 4 + food.carbs * 4 + food.fat * 9;
      expect(Math.abs(estimate - food.calories)).toBeLessThan(Math.max(25, food.calories * 0.2));
    }
  });

  it('should not allow two foods with the same name for the same user', async () => {
    await createFood('user-1');

    const result = await new CreateFoodUseCase(foods).execute({ userId: 'user-1', ...rice, name: 'arroz' });
    const other = await new CreateFoodUseCase(foods).execute({ userId: 'user-2', ...rice });

    expect(result.value).toBeInstanceOf(FoodAlreadyExistsError);
    expect(other.isRight()).toBe(true);
  });

  it('should keep the logged values when the food is edited or deleted', async () => {
    const food = await createFood('user-1');
    const add = await new AddMealEntryUseCase(foods, entries).execute({
      userId: 'user-1',
      foodId: food.id.toString(),
      date: day,
      meal: 'LUNCH',
      grams: 150,
    });
    if (add.isLeft()) throw add.value;

    await new EditFoodUseCase(foods).execute({ userId: 'user-1', foodId: food.id.toString(), ...rice, name: 'Arroz branco', calories: 200 });
    await new DeleteFoodUseCase(foods).execute({ userId: 'user-1', foodId: food.id.toString() });

    const [entry] = entries.items;
    expect(entry.name).toBe('Arroz');
    expect(roundNutrients(entry.nutrients)).toEqual({ calories: 192.5, protein: 3.8, carbs: 42.2, fat: 0.3 });
  });

  it("should not log another user's food", async () => {
    const food = await createFood('user-2');

    const result = await new AddMealEntryUseCase(foods, entries).execute({
      userId: 'user-1',
      foodId: food.id.toString(),
      date: day,
      meal: 'LUNCH',
      grams: 100,
    });

    expect(result.value).toBeInstanceOf(InvalidFoodError);
  });

  it('should change only the sent fields of an entry', async () => {
    const food = await createFood('user-1');
    const add = await new AddMealEntryUseCase(foods, entries).execute({
      userId: 'user-1',
      foodId: food.id.toString(),
      date: day,
      meal: 'LUNCH',
      grams: 100,
    });
    if (add.isLeft()) throw add.value;

    await new EditMealEntryUseCase(entries).execute({ userId: 'user-1', entryId: add.value.entry.id.toString(), grams: 50 });
    const other = await new EditMealEntryUseCase(entries).execute({ userId: 'user-2', entryId: add.value.entry.id.toString(), grams: 10 });

    expect(entries.items[0]).toMatchObject({ meal: 'LUNCH', grams: 50 });
    expect(other.isLeft()).toBe(true);
  });

  it("should return the day's entries, water and goals of the user only", async () => {
    const food = await createFood('user-1');
    const add = new AddMealEntryUseCase(foods, entries);
    await add.execute({ userId: 'user-1', foodId: food.id.toString(), date: day, meal: 'BREAKFAST', grams: 100 });
    await add.execute({ userId: 'user-1', foodId: food.id.toString(), date: parseDay('2026-12-28'), meal: 'LUNCH', grams: 100 });
    await new AddWaterIntakeUseCase(water).execute({ userId: 'user-1', date: day, ml: 250 });
    await new AddWaterIntakeUseCase(water).execute({ userId: 'user-2', date: day, ml: 500 });
    await goals.save('user-1', { calories: 2000, protein: null, carbs: null, fat: null, waterMl: 2000 });

    const result = await new GetNutritionDayUseCase(entries, water, goals).execute({ userId: 'user-1', date: day });

    expect(result.value.entries).toHaveLength(1);
    expect(result.value.water.map((intake) => intake.ml)).toEqual([250]);
    expect(result.value.goals).toMatchObject({ calories: 2000, waterMl: 2000 });
    expect(roundNutrients(sumNutrients(result.value.entries.map((entry) => entry.nutrients))).calories).toBe(128.3);
  });

  it('should return every day of the period with its totals and water', async () => {
    const food = await createFood('user-1');
    const add = new AddMealEntryUseCase(foods, entries);
    await add.execute({ userId: 'user-1', foodId: food.id.toString(), date: parseDay('2026-12-28'), meal: 'LUNCH', grams: 100 });
    await add.execute({ userId: 'user-1', foodId: food.id.toString(), date: parseDay('2026-12-28'), meal: 'DINNER', grams: 50 });
    await add.execute({ userId: 'user-1', foodId: food.id.toString(), date: parseDay('2027-01-04'), meal: 'LUNCH', grams: 100 });
    await new AddWaterIntakeUseCase(water).execute({ userId: 'user-1', date: parseDay('2026-12-30'), ml: 250 });
    await new AddWaterIntakeUseCase(water).execute({ userId: 'user-1', date: parseDay('2026-12-30'), ml: 500 });

    const result = await new GetNutritionHistoryUseCase(entries, water, goals).execute({
      userId: 'user-1',
      from: parseDay('2026-12-28'),
      to: parseDay('2027-01-03'),
    });

    const { days } = result.value;
    expect(days.map((day) => day.date.toISOString().slice(0, 10))).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(days[0]).toMatchObject({ entries: 2, totals: { calories: 192.5 } });
    expect(days[1]).toMatchObject({ entries: 0, waterMl: 0, totals: { calories: 0 } });
    expect(days[2].waterMl).toBe(750);
  });
});
