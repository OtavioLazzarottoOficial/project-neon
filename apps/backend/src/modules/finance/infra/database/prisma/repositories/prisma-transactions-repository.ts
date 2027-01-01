import { injectable } from 'tsyringe';
import {
  FindTransactionsByPeriodParams,
  TransactionTotalsByAccount,
  TransactionsRepository,
} from '@/modules/finance/domain/application/repositories/transactions-repository';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';
import { PrismaTransactionMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-transaction-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaTransactionsRepository implements TransactionsRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Transaction | null> {
    const transaction = await this.prisma.transaction.findUnique({ where: { id } });
    return transaction ? PrismaTransactionMapper.toDomain(transaction) : null;
  }

  async findManyByPeriod({ userId, from, to }: FindTransactionsByPeriodParams): Promise<Transaction[]> {
    const transactions = await this.prisma.transaction.findMany({
      where: { userId, date: { gte: from, lt: to } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
    return transactions.map(PrismaTransactionMapper.toDomain);
  }

  async countByCategoryId(categoryId: string): Promise<number> {
    return this.prisma.transaction.count({ where: { categoryId } });
  }

  async countByAccountId(accountId: string): Promise<number> {
    return this.prisma.transaction.count({ where: { accountId } });
  }

  async sumByAccount(userId: string, until: Date): Promise<TransactionTotalsByAccount> {
    const rows = await this.prisma.transaction.groupBy({
      by: ['accountId', 'type'],
      where: { userId, date: { lte: until } },
      _sum: { amount: true },
    });

    const totals: TransactionTotalsByAccount = new Map();
    for (const row of rows) {
      const entry = totals.get(row.accountId) ?? { income: 0, expense: 0 };
      if (row.type === 'INCOME') entry.income += row._sum.amount ?? 0;
      else entry.expense += row._sum.amount ?? 0;
      totals.set(row.accountId, entry);
    }
    return totals;
  }

  async createMany(transactions: Transaction[]): Promise<void> {
    await this.prisma.transaction.createMany({
      data: transactions.map(PrismaTransactionMapper.toPrisma),
      // Lançamento de recorrência já gerado na mesma data (índice único): ignora
      skipDuplicates: true,
    });
  }

  async save(transaction: Transaction): Promise<void> {
    const { id, ...data } = PrismaTransactionMapper.toPrisma(transaction);
    await this.prisma.transaction.update({ where: { id }, data });
  }

  async delete(transaction: Transaction): Promise<void> {
    await this.prisma.transaction.delete({ where: { id: transaction.id.toString() } });
  }

  async deleteManyByInstallmentGroupId(userId: string, groupId: string): Promise<void> {
    await this.prisma.transaction.deleteMany({ where: { userId, installmentGroupId: groupId } });
  }
}
