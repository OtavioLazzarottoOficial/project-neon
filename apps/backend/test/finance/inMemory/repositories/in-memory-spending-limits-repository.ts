import { SpendingLimitsRepository } from '@/modules/finance/domain/application/repositories/spending-limits-repository';

export class InMemorySpendingLimitsRepository implements SpendingLimitsRepository {
  public defaults = new Map<string, number>();
  /** Chave "usuário:mês". */
  public months = new Map<string, number>();

  async findForMonth(userId: string, month: string) {
    return { default: this.defaults.get(userId) ?? null, month: this.months.get(`${userId}:${month}`) ?? null };
  }

  async setDefault(userId: string, amount: number | null) {
    if (amount === null) this.defaults.delete(userId);
    else this.defaults.set(userId, amount);
  }

  async setForMonth(userId: string, month: string, amount: number | null) {
    const key = `${userId}:${month}`;
    if (amount === null) this.months.delete(key);
    else this.months.set(key, amount);
  }
}
