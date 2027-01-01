import { FoodsRepository } from '@/modules/nutrition/domain/application/repositories/foods-repository';
import { Food } from '@/modules/nutrition/domain/enterprise/entities/food';

export class InMemoryFoodsRepository implements FoodsRepository {
  public items: Food[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findByName(userId: string, name: string) {
    return this.items.find((item) => item.isOwnedBy(userId) && item.name.toLowerCase() === name.toLowerCase()) ?? null;
  }

  async findManyByUserId(userId: string) {
    return this.items.filter((item) => item.isOwnedBy(userId)).sort((a, b) => a.name.localeCompare(b.name));
  }

  async create(food: Food) {
    this.items.push(food);
  }

  async createMany(foods: Food[]) {
    for (const food of foods) {
      if (!(await this.findByName(food.userId.toString(), food.name))) this.items.push(food);
    }
  }

  async save(food: Food) {
    const index = this.items.findIndex((item) => item.id.equals(food.id));
    this.items[index] = food;
  }

  async delete(food: Food) {
    this.items = this.items.filter((item) => !item.id.equals(food.id));
  }
}
