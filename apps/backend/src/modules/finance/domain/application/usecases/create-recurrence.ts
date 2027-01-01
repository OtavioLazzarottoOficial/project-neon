import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { findOwnedAccount } from '@/modules/finance/domain/application/utils/owned-account';
import { generateDueTransactions } from '@/modules/finance/domain/application/utils/recurrence-schedule';
import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

interface CreateRecurrenceUseCaseRequest {
  userId: string;
  categoryId: string;
  accountId: string;
  type: TransactionType;
  description: string;
  /** Valor de cada mês, em centavos. */
  amount: number;
  /** Primeiro lançamento; o dia dele vira o dia de todo mês. */
  startDate: Date;
  /** Hoje, meia-noite UTC: os meses até hoje já são lançados. */
  today: Date;
}

type CreateRecurrenceUseCaseResponse = Either<
  InvalidCategoryError | InvalidAccountError,
  { recurrence: Recurrence; transactions: Transaction[] }
>;

@injectable()
export class CreateRecurrenceUseCase {
  constructor(
    private categoriesRepository: CategoriesRepository,
    private recurrencesRepository: RecurrencesRepository,
    private transactionsRepository: TransactionsRepository,
    private accountsRepository: AccountsRepository,
  ) {}

  async execute(request: CreateRecurrenceUseCaseRequest): Promise<CreateRecurrenceUseCaseResponse> {
    const { userId, categoryId, accountId, type, description, amount, startDate, today } = request;

    const category = await this.categoriesRepository.findById(categoryId);
    if (!category || !category.isOwnedBy(userId) || category.type !== type) {
      return left(new InvalidCategoryError());
    }

    const account = await findOwnedAccount(this.accountsRepository, userId, accountId);
    if (!account) return left(new InvalidAccountError());

    const recurrence = Recurrence.create({
      userId: new UniqueEntityID(userId),
      categoryId: category.id,
      accountId: account.id,
      type,
      description,
      amount,
      day: startDate.getUTCDate(),
      nextDate: startDate,
    });

    // Começou hoje ou antes: os lançamentos até hoje já entram
    const transactions = generateDueTransactions(recurrence, today);

    await this.recurrencesRepository.create(recurrence);
    await this.transactionsRepository.createMany(transactions);

    return right({ recurrence, transactions });
  }
}
