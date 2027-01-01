import {
  FindTransactionsByPeriodParams,
  TransactionTotalsByAccount,
  TransactionsRepository,
} from '@/modules/finance/domain/application/repositories/transactions-repository';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export class InMemoryTransactionsRepository implements TransactionsRepository {
  public items: Transaction[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findManyByPeriod({ userId, from, to }: FindTransactionsByPeriodParams) {
    return this.items
      .filter((item) => item.isOwnedBy(userId) && item.date >= from && item.date < to)
      .sort((a, b) => b.date.getTime() - a.date.getTime() || b.createdAt.getTime() - a.createdAt.getTime());
  }

  async countByCategoryId(categoryId: string) {
    return this.items.filter((item) => item.categoryId.toString() === categoryId).length;
  }

  async countByAccountId(accountId: string) {
    return this.items.filter((item) => item.accountId.toString() === accountId).length;
  }

  async sumByAccount(userId: string, until: Date) {
    const totals: TransactionTotalsByAccount = new Map();
    for (const item of this.items) {
      if (!item.isOwnedBy(userId) || item.date > until) continue;
      const id = item.accountId.toString();
      const entry = totals.get(id) ?? { income: 0, expense: 0 };
      if (item.type === TransactionType.INCOME) entry.income += item.amount;
      else entry.expense += item.amount;
      totals.set(id, entry);
    }
    return totals;
  }

  async createMany(transactions: Transaction[]) {
    // Como o índice único (recorrência, data) do banco
    const exists = (transaction: Transaction) =>
      transaction.recurrenceId !== null &&
      this.items.some(
        (item) =>
          item.recurrenceId?.equals(transaction.recurrenceId!) && item.date.getTime() === transaction.date.getTime(),
      );
    this.items.push(...transactions.filter((transaction) => !exists(transaction)));
  }

  async save(transaction: Transaction) {
    const index = this.items.findIndex((item) => item.id.equals(transaction.id));
    this.items[index] = transaction;
  }

  async delete(transaction: Transaction) {
    this.items = this.items.filter((item) => !item.id.equals(transaction.id));
  }

  async deleteManyByInstallmentGroupId(userId: string, groupId: string) {
    this.items = this.items.filter(
      (item) => !(item.isOwnedBy(userId) && item.installment?.groupId.toString() === groupId),
    );
  }
}
