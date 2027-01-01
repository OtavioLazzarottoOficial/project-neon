import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { findOwnedAccount } from '@/modules/finance/domain/application/utils/owned-account';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

interface EditTransactionUseCaseRequest {
  userId: string;
  transactionId: string;
  categoryId: string;
  accountId: string;
  type: TransactionType;
  description: string;
  amount: number;
  date: Date;
}

type EditTransactionUseCaseResponse = Either<
  ResourceNotFoundError | InvalidCategoryError | InvalidAccountError,
  { transaction: Transaction }
>;

/** Edita um lançamento. Numa compra parcelada, muda só a parcela escolhida. */
@injectable()
export class EditTransactionUseCase {
  constructor(
    private categoriesRepository: CategoriesRepository,
    private transactionsRepository: TransactionsRepository,
    private accountsRepository: AccountsRepository,
  ) {}

  async execute(request: EditTransactionUseCaseRequest): Promise<EditTransactionUseCaseResponse> {
    const { userId, transactionId, categoryId, accountId, type, description, amount, date } = request;

    const transaction = await this.transactionsRepository.findById(transactionId);
    if (!transaction || !transaction.isOwnedBy(userId)) {
      return left(new ResourceNotFoundError());
    }

    const category = await this.categoriesRepository.findById(categoryId);
    if (!category || !category.isOwnedBy(userId) || category.type !== type) {
      return left(new InvalidCategoryError());
    }

    const account = await findOwnedAccount(this.accountsRepository, userId, accountId);
    if (!account) return left(new InvalidAccountError());

    transaction.update({ type, categoryId: category.id, accountId: account.id, description, amount, date });
    await this.transactionsRepository.save(transaction);

    return right({ transaction });
  }
}
