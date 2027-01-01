import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import {
  MonthSpendingLimits,
  SpendingLimitsRepository,
} from '@/modules/finance/domain/application/repositories/spending-limits-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { MonthSummary } from '@/modules/finance/domain/application/usecases/fetch-transactions';
import { monthOf, monthRange, shiftMonth } from '@/modules/finance/domain/application/utils/calendar';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

/** Quantos meses o histórico mostra, contando o mês escolhido. */
export const DASHBOARD_HISTORY_MONTHS = 6;

interface GetDashboardUseCaseRequest {
  userId: string;
  /** Mês no formato "2026-12". */
  month: string;
}

export interface CategoryTotal {
  categoryId: string;
  amount: number;
}

export interface MonthTotals {
  month: string;
  income: number;
  expense: number;
}

export interface Dashboard {
  /** Totais do mês escolhido, em centavos. */
  summary: MonthSummary;
  /** Despesas do mês por categoria, da maior para a menor. */
  expensesByCategory: CategoryTotal[];
  /** Receitas e despesas dos últimos meses, do mais antigo ao mês escolhido. */
  history: MonthTotals[];
  /** Limite de gastos total do mês: o de todo mês e o só deste mês (que vale no lugar dele). */
  spendingLimit: MonthSpendingLimits;
}

type GetDashboardUseCaseResponse = Either<never, Dashboard>;

@injectable()
export class GetDashboardUseCase {
  constructor(
    private transactionsRepository: TransactionsRepository,
    private spendingLimitsRepository: SpendingLimitsRepository,
  ) {}

  async execute({ userId, month }: GetDashboardUseCaseRequest): Promise<GetDashboardUseCaseResponse> {
    const firstMonth = shiftMonth(month, -(DASHBOARD_HISTORY_MONTHS - 1));
    const [transactions, spendingLimit] = await Promise.all([
      this.transactionsRepository.findManyByPeriod({
        userId,
        from: monthRange(firstMonth).from,
        to: monthRange(month).to,
      }),
      this.spendingLimitsRepository.findForMonth(userId, month),
    ]);

    // Todos os meses aparecem, mesmo sem lançamentos
    const history = new Map<string, MonthTotals>();
    for (let index = 0; index < DASHBOARD_HISTORY_MONTHS; index++) {
      const key = shiftMonth(firstMonth, index);
      history.set(key, { month: key, income: 0, expense: 0 });
    }

    const byCategory = new Map<string, number>();

    for (const transaction of transactions) {
      const key = monthOf(transaction.date);
      const totals = history.get(key);
      if (!totals) continue;

      if (transaction.type === TransactionType.INCOME) {
        totals.income += transaction.amount;
      } else {
        totals.expense += transaction.amount;
        if (key === month) {
          const categoryId = transaction.categoryId.toString();
          byCategory.set(categoryId, (byCategory.get(categoryId) ?? 0) + transaction.amount);
        }
      }
    }

    const current = history.get(month)!;
    const expensesByCategory = [...byCategory]
      .map(([categoryId, amount]) => ({ categoryId, amount }))
      .sort((a, b) => b.amount - a.amount);

    return right({
      summary: { income: current.income, expense: current.expense, balance: current.income - current.expense },
      expensesByCategory,
      history: [...history.values()],
      spendingLimit,
    });
  }
}
