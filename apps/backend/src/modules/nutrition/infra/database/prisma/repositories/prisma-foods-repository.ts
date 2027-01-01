import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { FoodsRepository } from '@/modules/nutrition/domain/application/repositories/foods-repository';
import { Food } from '@/modules/nutrition/domain/enterprise/entities/food';
import { PrismaFoodMapper } from '@/modules/nutrition/infra/database/prisma/mappers/prisma-nutrition-mappers';

@injectable()
export class PrismaFoodsRepository implements FoodsRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Food | null> {
    const food = await this.prisma.food.findUnique({ where: { id } });
    return food ? PrismaFoodMapper.toDomain(food) : null;
  }

  async findByName(userId: string, name: string): Promise<Food | null> {
    const food = await this.prisma.food.findFirst({ where: { userId, name: { equals: name, mode: 'insensitive' } } });
    return food ? PrismaFoodMapper.toDomain(food) : null;
  }

  async findManyByUserId(userId: string): Promise<Food[]> {
    const foods = await this.prisma.food.findMany({ where: { userId }, orderBy: { name: 'asc' } });
    return foods.map(PrismaFoodMapper.toDomain);
  }

  async create(food: Food): Promise<void> {
    await this.prisma.food.create({ data: PrismaFoodMapper.toPrisma(food) });
  }

  async createMany(foods: Food[]): Promise<void> {
    await this.prisma.food.createMany({ data: foods.map(PrismaFoodMapper.toPrisma), skipDuplicates: true });
  }

  async save(food: Food): Promise<void> {
    await this.prisma.food.update({ where: { id: food.id.toString() }, data: PrismaFoodMapper.toPrisma(food) });
  }

  async delete(food: Food): Promise<void> {
    await this.prisma.food.delete({ where: { id: food.id.toString() } });
  }
}
