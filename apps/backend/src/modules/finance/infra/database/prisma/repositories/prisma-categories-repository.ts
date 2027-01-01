import { injectable } from 'tsyringe';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { Category } from '@/modules/finance/domain/enterprise/entities/category';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { PrismaCategoryMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-category-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaCategoriesRepository implements CategoriesRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Category | null> {
    const category = await this.prisma.category.findUnique({ where: { id } });
    return category ? PrismaCategoryMapper.toDomain(category) : null;
  }

  async findByName(userId: string, type: TransactionType, name: string): Promise<Category | null> {
    const category = await this.prisma.category.findFirst({
      where: { userId, type, name: { equals: name, mode: 'insensitive' } },
    });
    return category ? PrismaCategoryMapper.toDomain(category) : null;
  }

  async findManyByUserId(userId: string): Promise<Category[]> {
    const categories = await this.prisma.category.findMany({
      where: { userId },
      // Enum INCOME, EXPENSE: decrescente põe as despesas primeiro
      orderBy: [{ type: 'desc' }, { name: 'asc' }],
    });
    return categories.map(PrismaCategoryMapper.toDomain);
  }

  async createMany(categories: Category[]): Promise<void> {
    await this.prisma.category.createMany({ data: categories.map(PrismaCategoryMapper.toPrisma) });
  }

  async save(category: Category): Promise<void> {
    const { id, ...data } = PrismaCategoryMapper.toPrisma(category);
    await this.prisma.category.update({ where: { id }, data });
  }

  async delete(category: Category): Promise<void> {
    await this.prisma.category.delete({ where: { id: category.id.toString() } });
  }
}
