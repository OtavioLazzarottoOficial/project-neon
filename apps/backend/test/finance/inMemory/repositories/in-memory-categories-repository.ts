import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { Category } from '@/modules/finance/domain/enterprise/entities/category';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export class InMemoryCategoriesRepository implements CategoriesRepository {
  public items: Category[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findByName(userId: string, type: TransactionType, name: string) {
    return (
      this.items.find(
        (item) => item.isOwnedBy(userId) && item.type === type && item.name.toLowerCase() === name.toLowerCase(),
      ) ?? null
    );
  }

  async findManyByUserId(userId: string) {
    return this.items
      .filter((item) => item.isOwnedBy(userId))
      // Despesas primeiro (como no banco: ordem do enum, decrescente), depois por nome
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, 'pt-BR'));
  }

  async createMany(categories: Category[]) {
    this.items.push(...categories);
  }

  async save(category: Category) {
    const index = this.items.findIndex((item) => item.id.equals(category.id));
    this.items[index] = category;
  }

  async delete(category: Category) {
    this.items = this.items.filter((item) => !item.id.equals(category.id));
  }
}
