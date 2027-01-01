import { WaterIntakesRepository } from '@/modules/nutrition/domain/application/repositories/water-intakes-repository';
import { WaterIntake } from '@/modules/nutrition/domain/enterprise/entities/water-intake';

export class InMemoryWaterIntakesRepository implements WaterIntakesRepository {
  public items: WaterIntake[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findManyByDate(userId: string, date: Date) {
    return this.items.filter((item) => item.isOwnedBy(userId) && item.date.getTime() === date.getTime());
  }

  async sumByDayBetween(userId: string, from: Date, to: Date) {
    const totals = new Map<number, number>();
    for (const item of this.items) {
      if (!item.isOwnedBy(userId) || item.date < from || item.date > to) continue;
      totals.set(item.date.getTime(), (totals.get(item.date.getTime()) ?? 0) + item.ml);
    }
    return [...totals].map(([time, ml]) => ({ date: new Date(time), ml }));
  }

  async create(intake: WaterIntake) {
    this.items.push(intake);
  }

  async delete(intake: WaterIntake) {
    this.items = this.items.filter((item) => !item.id.equals(intake.id));
  }
}
