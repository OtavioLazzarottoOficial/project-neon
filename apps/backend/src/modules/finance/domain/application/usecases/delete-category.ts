import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { CategoryInUseError } from '@/modules/finance/domain/application/usecases/errors/category-in-use-error';

interface DeleteCategoryUseCaseRequest {
  userId: string;
  categoryId: string;
}

type DeleteCategoryUseCaseResponse = Either<ResourceNotFoundError | CategoryInUseError, null>;

@injectable()
export class DeleteCategoryUseCase {
  constructor(
    private categoriesRepository: CategoriesRepository,
    private transactionsRepository: TransactionsRepository,
    private recurrencesRepository: RecurrencesRepository,
  ) {}

  async execute({ userId, categoryId }: DeleteCategoryUseCaseRequest): Promise<DeleteCategoryUseCaseResponse> {
    const category = await this.categoriesRepository.findById(categoryId);

    if (!category || !category.isOwnedBy(userId)) {
      return left(new ResourceNotFoundError());
    }

    const [transactions, recurrences] = await Promise.all([
      this.transactionsRepository.countByCategoryId(categoryId),
      this.recurrencesRepository.countByCategoryId(categoryId),
    ]);
    if (transactions > 0 || recurrences > 0) {
      return left(new CategoryInUseError());
    }

    await this.categoriesRepository.delete(category);

    return right(null);
  }
}
