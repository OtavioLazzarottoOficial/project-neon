import { MealEntry } from '@/modules/nutrition/domain/enterprise/entities/meal-entry';

export abstract class MealEntriesRepository {
  abstract findById(id: string): Promise<MealEntry | null>;
  /** Do dia, na ordem em que foram registrados. */
  abstract findManyByDate(userId: string, date: Date): Promise<MealEntry[]>;
  /** Do período (com os dois dias), por dia. */
  abstract findManyBetween(userId: string, from: Date, to: Date): Promise<MealEntry[]>;
  abstract create(entry: MealEntry): Promise<void>;
  abstract save(entry: MealEntry): Promise<void>;
  abstract delete(entry: MealEntry): Promise<void>;
}
