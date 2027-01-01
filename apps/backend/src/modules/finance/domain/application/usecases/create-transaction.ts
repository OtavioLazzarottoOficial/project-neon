import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { addMonths, splitAmount } from '@/modules/finance/domain/application/utils/calendar';
import { findOwnedAccount } from '@/modules/finance/domain/application/utils/owned-account';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

interface CreateTransactionUseCaseRequest {
  userId: string;
  categoryId: string;
  accountId: string;
  type: TransactionType;
  description: string;
  /** Valor total em centavos. Parcelado, é dividido entre as parcelas. */
  amount: number;
  /** Data do lançamento (ou da primeira parcela). */
  date: Date;
  /** 1 = à vista. Mais que 1 gera uma parcela por mês. */
  installments: number;
}

type CreateTransactionUseCaseResponse = Either<InvalidCategoryError | InvalidAccountError, { transactions: Transaction[] }>;

@injectable()
export class CreateTransactionUseCase {
  constructor(
    private categoriesRepository: CategoriesRepository,
    private transactionsRepository: TransactionsRepository,
    private accountsRepository: AccountsRepository,
  ) {}

  async execute(request: CreateTransactionUseCaseRequest): Promise<CreateTransactionUseCaseResponse> {
    const { userId, categoryId, accountId, type, description, amount, date, installments } = request;

    const category = await this.categoriesRepository.findById(categoryId);
    if (!category || !category.isOwnedBy(userId) || category.type !== type) {
      return left(new InvalidCategoryError());
    }

    const account = await findOwnedAccount(this.accountsRepository, userId, accountId);
    if (!account) return left(new InvalidAccountError());

    const groupId = installments > 1 ? new UniqueEntityID() : null;

    const transactions = splitAmount(amount, installments).map((installmentAmount, index) =>
      Transaction.create({
        userId: new UniqueEntityID(userId),
        categoryId: category.id,
        accountId: account.id,
        type,
        description,
        amount: installmentAmount,
        date: addMonths(date, index),
        installment: groupId ? { groupId, number: index + 1, total: installments } : null,
      }),
    );

    await this.transactionsRepository.createMany(transactions);

    return right({ transactions });
  }
}
