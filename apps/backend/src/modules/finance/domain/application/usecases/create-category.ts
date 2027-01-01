import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { BudgetNotAllowedError } from '@/modules/finance/domain/application/usecases/errors/budget-not-allowed-error';
import { CategoryAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/category-already-exists-error';
import { Category } from '@/modules/finance/domain/enterprise/entities/category';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

interface CreateCategoryUseCaseRequest {
  userId: string;
  name: string;
  type: TransactionType;
  color: CategoryColor;
  /** Limite por mês em centavos (só despesas). */
  monthlyBudget?: number | null;
}

type CreateCategoryUseCaseResponse = Either<CategoryAlreadyExistsError | BudgetNotAllowedError, { category: Category }>;

@injectable()
export class CreateCategoryUseCase {
  constructor(private categoriesRepository: CategoriesRepository) {}

  async execute({ userId, name, type, color, monthlyBudget = null }: CreateCategoryUseCaseRequest): Promise<CreateCategoryUseCaseResponse> {
    if (monthlyBudget !== null && type !== TransactionType.EXPENSE) {
      return left(new BudgetNotAllowedError());
    }

    if (await this.categoriesRepository.findByName(userId, type, name)) {
      return left(new CategoryAlreadyExistsError(name));
    }

    const category = Category.create({ userId: new UniqueEntityID(userId), name, type, color, monthlyBudget });
    await this.categoriesRepository.createMany([category]);

    return right({ category });
  }
}
