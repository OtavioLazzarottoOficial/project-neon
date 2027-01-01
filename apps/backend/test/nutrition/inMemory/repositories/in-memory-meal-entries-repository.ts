import { MealEntriesRepository } from '@/modules/nutrition/domain/application/repositories/meal-entries-repository';
import { MealEntry } from '@/modules/nutrition/domain/enterprise/entities/meal-entry';

export class InMemoryMealEntriesRepository implements MealEntriesRepository {
  public items: MealEntry[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findManyByDate(userId: string, date: Date) {
    return this.items.filter((item) => item.isOwnedBy(userId) && item.date.getTime() === date.getTime());
  }

  async findManyBetween(userId: string, from: Date, to: Date) {
    return this.items.filter((item) => item.isOwnedBy(userId) && item.date >= from && item.date <= to);
  }

  async create(entry: MealEntry) {
    this.items.push(entry);
  }

  async save(entry: MealEntry) {
    const index = this.items.findIndex((item) => item.id.equals(entry.id));
    this.items[index] = entry;
  }

  async delete(entry: MealEntry) {
    this.items = this.items.filter((item) => !item.id.equals(entry.id));
  }
}
