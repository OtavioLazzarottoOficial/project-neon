import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { BudgetNotAllowedError } from '@/modules/finance/domain/application/usecases/errors/budget-not-allowed-error';
import { CategoryAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/category-already-exists-error';
import { Category } from '@/modules/finance/domain/enterprise/entities/category';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

interface EditCategoryUseCaseRequest {
  userId: string;
  categoryId: string;
  name: string;
  color: CategoryColor;
  /** Limite por mês em centavos; null tira o limite e undefined mantém o atual. */
  monthlyBudget?: number | null;
}

type EditCategoryUseCaseResponse = Either<ResourceNotFoundError | CategoryAlreadyExistsError | BudgetNotAllowedError, { category: Category }>;

@injectable()
export class EditCategoryUseCase {
  constructor(private categoriesRepository: CategoriesRepository) {}

  async execute({ userId, categoryId, name, color, monthlyBudget }: EditCategoryUseCaseRequest): Promise<EditCategoryUseCaseResponse> {
    const category = await this.categoriesRepository.findById(categoryId);

    // Categoria de outro usuário é tratada como inexistente: não revela que existe
    if (!category || !category.isOwnedBy(userId)) {
      return left(new ResourceNotFoundError());
    }

    if (monthlyBudget != null && category.type !== TransactionType.EXPENSE) {
      return left(new BudgetNotAllowedError());
    }

    const sameName = await this.categoriesRepository.findByName(userId, category.type, name);
    if (sameName && !sameName.id.equals(category.id)) {
      return left(new CategoryAlreadyExistsError(name));
    }

    category.name = name;
    category.color = color;
    if (monthlyBudget !== undefined) category.monthlyBudget = monthlyBudget;
    await this.categoriesRepository.save(category);

    return right({ category });
  }
}
