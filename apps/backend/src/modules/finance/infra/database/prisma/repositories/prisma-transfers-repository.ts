import { injectable } from 'tsyringe';
import {
  TransferTotalsByAccount,
  TransfersRepository,
} from '@/modules/finance/domain/application/repositories/transfers-repository';
import { Transfer } from '@/modules/finance/domain/enterprise/entities/transfer';
import { PrismaTransferMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-transfer-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaTransfersRepository implements TransfersRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Transfer | null> {
    const transfer = await this.prisma.transfer.findUnique({ where: { id } });
    return transfer ? PrismaTransferMapper.toDomain(transfer) : null;
  }

  async findManyByPeriod({ userId, from, to }: { userId: string; from: Date; to: Date }): Promise<Transfer[]> {
    const transfers = await this.prisma.transfer.findMany({
      where: { userId, date: { gte: from, lt: to } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
    return transfers.map(PrismaTransferMapper.toDomain);
  }

  async countByAccountId(accountId: string): Promise<number> {
    return this.prisma.transfer.count({ where: { OR: [{ fromAccountId: accountId }, { toAccountId: accountId }] } });
  }

  async sumByAccount(userId: string, until: Date): Promise<TransferTotalsByAccount> {
    const where = { userId, date: { lte: until } };
    const [outgoing, incoming] = await Promise.all([
      this.prisma.transfer.groupBy({ by: ['fromAccountId'], where, _sum: { amount: true } }),
      this.prisma.transfer.groupBy({ by: ['toAccountId'], where, _sum: { amount: true } }),
    ]);

    const totals: TransferTotalsByAccount = new Map();
    const entry = (id: string) => totals.get(id) ?? totals.set(id, { in: 0, out: 0 }).get(id)!;
    for (const row of outgoing) entry(row.fromAccountId).out += row._sum.amount ?? 0;
    for (const row of incoming) entry(row.toAccountId).in += row._sum.amount ?? 0;
    return totals;
  }

  async create(transfer: Transfer): Promise<void> {
    await this.prisma.transfer.create({ data: PrismaTransferMapper.toPrisma(transfer) });
  }

  async delete(transfer: Transfer): Promise<void> {
    await this.prisma.transfer.delete({ where: { id: transfer.id.toString() } });
  }
}
