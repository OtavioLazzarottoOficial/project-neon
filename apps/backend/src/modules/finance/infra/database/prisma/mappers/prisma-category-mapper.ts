import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Category } from '@/modules/finance/domain/enterprise/entities/category';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { Prisma, Category as PrismaCategory } from '@/generated/prisma/client';

export class PrismaCategoryMapper {
  static toDomain(raw: PrismaCategory) {
    return Category.create(
      {
        userId: new UniqueEntityID(raw.userId),
        name: raw.name,
        type: raw.type === 'INCOME' ? TransactionType.INCOME : TransactionType.EXPENSE,
        color: raw.color as CategoryColor,
        monthlyBudget: raw.monthlyBudget,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(category: Category): Prisma.CategoryUncheckedCreateInput {
    return {
      id: category.id.toString(),
      userId: category.userId.toString(),
      name: category.name,
      type: category.type,
      color: category.color,
      monthlyBudget: category.monthlyBudget,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}
