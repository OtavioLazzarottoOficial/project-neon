import { injectable } from 'tsyringe';
import { SpendingLimitsRepository } from '@/modules/finance/domain/application/repositories/spending-limits-repository';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaSpendingLimitsRepository implements SpendingLimitsRepository {
  constructor(private prisma: PrismaService) {}

  async findForMonth(userId: string, month: string) {
    const [user, monthLimit] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { monthlySpendingLimit: true } }),
      this.prisma.monthlySpendingLimit.findUnique({ where: { userId_month: { userId, month } } }),
    ]);
    return { default: user?.monthlySpendingLimit ?? null, month: monthLimit?.amount ?? null };
  }

  async setDefault(userId: string, amount: number | null) {
    await this.prisma.user.update({ where: { id: userId }, data: { monthlySpendingLimit: amount } });
  }

  async setForMonth(userId: string, month: string, amount: number | null) {
    if (amount === null) {
      await this.prisma.monthlySpendingLimit.deleteMany({ where: { userId, month } });
      return;
    }
    // Um por usuário e mês (índice único): cria ou troca o valor
    await this.prisma.monthlySpendingLimit.upsert({
      where: { userId_month: { userId, month } },
      create: { userId, month, amount },
      update: { amount },
    });
  }
}
