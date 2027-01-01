import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { monthRange } from '@/modules/finance/domain/application/utils/calendar';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

interface FetchTransactionsUseCaseRequest {
  userId: string;
  /** Mês no formato "2026-12". */
  month: string;
  type?: TransactionType;
  categoryId?: string;
  accountId?: string;
}

/** Totais do mês inteiro, em centavos (não dependem dos filtros de tipo, categoria e conta). */
export interface MonthSummary {
  income: number;
  expense: number;
  balance: number;
}

type FetchTransactionsUseCaseResponse = Either<never, { transactions: Transaction[]; summary: MonthSummary }>;

@injectable()
export class FetchTransactionsUseCase {
  constructor(private transactionsRepository: TransactionsRepository) {}

  async execute({ userId, month, type, categoryId, accountId }: FetchTransactionsUseCaseRequest): Promise<FetchTransactionsUseCaseResponse> {
    const monthTransactions = await this.transactionsRepository.findManyByPeriod({ userId, ...monthRange(month) });

    const sum = (kind: TransactionType) =>
      monthTransactions.filter((item) => item.type === kind).reduce((total, item) => total + item.amount, 0);
    const income = sum(TransactionType.INCOME);
    const expense = sum(TransactionType.EXPENSE);

    const transactions = monthTransactions.filter(
      (item) =>
        (!type || item.type === type) &&
        (!categoryId || item.categoryId.toString() === categoryId) &&
        (!accountId || item.accountId.toString() === accountId),
    );

    return right({ transactions, summary: { income, expense, balance: income - expense } });
  }
}
