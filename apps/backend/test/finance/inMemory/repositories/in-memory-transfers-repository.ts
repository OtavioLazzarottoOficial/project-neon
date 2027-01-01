import {
  TransferTotalsByAccount,
  TransfersRepository,
} from '@/modules/finance/domain/application/repositories/transfers-repository';
import { Transfer } from '@/modules/finance/domain/enterprise/entities/transfer';

export class InMemoryTransfersRepository implements TransfersRepository {
  public items: Transfer[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findManyByPeriod({ userId, from, to }: { userId: string; from: Date; to: Date }) {
    return this.items
      .filter((item) => item.isOwnedBy(userId) && item.date >= from && item.date < to)
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  async countByAccountId(accountId: string) {
    return this.items.filter(
      (item) => item.fromAccountId.toString() === accountId || item.toAccountId.toString() === accountId,
    ).length;
  }

  async sumByAccount(userId: string, until: Date) {
    const totals: TransferTotalsByAccount = new Map();
    const entry = (id: string) => totals.get(id) ?? totals.set(id, { in: 0, out: 0 }).get(id)!;
    for (const item of this.items) {
      if (!item.isOwnedBy(userId) || item.date > until) continue;
      entry(item.fromAccountId.toString()).out += item.amount;
      entry(item.toAccountId.toString()).in += item.amount;
    }
    return totals;
  }

  async create(transfer: Transfer) {
    this.items.push(transfer);
  }

  async delete(transfer: Transfer) {
    this.items = this.items.filter((item) => !item.id.equals(transfer.id));
  }
}
