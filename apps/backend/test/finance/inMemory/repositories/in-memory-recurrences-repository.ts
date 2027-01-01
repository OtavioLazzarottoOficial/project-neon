import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';

export class InMemoryRecurrencesRepository implements RecurrencesRepository {
  public items: Recurrence[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findManyByUserId(userId: string) {
    return this.items
      .filter((item) => item.isOwnedBy(userId))
      .sort((a, b) => a.type.localeCompare(b.type) || a.day - b.day);
  }

  async findDueByUserId(userId: string, today: Date) {
    return this.items.filter((item) => item.isOwnedBy(userId) && item.nextDate.getTime() <= today.getTime());
  }

  async countByCategoryId(categoryId: string) {
    return this.items.filter((item) => item.categoryId.toString() === categoryId).length;
  }

  async countByAccountId(accountId: string) {
    return this.items.filter((item) => item.accountId.toString() === accountId).length;
  }

  async create(recurrence: Recurrence) {
    this.items.push(recurrence);
  }

  async save(recurrence: Recurrence) {
    const index = this.items.findIndex((item) => item.id.equals(recurrence.id));
    this.items[index] = recurrence;
  }

  async delete(recurrence: Recurrence) {
    this.items = this.items.filter((item) => !item.id.equals(recurrence.id));
  }
}
