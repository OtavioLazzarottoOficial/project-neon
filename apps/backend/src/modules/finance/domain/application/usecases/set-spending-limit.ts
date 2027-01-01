import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import {
  MonthSpendingLimits,
  SpendingLimitsRepository,
} from '@/modules/finance/domain/application/repositories/spending-limits-repository';

interface SetSpendingLimitUseCaseRequest {
  userId: string;
  /** "2026-12": limite só desse mês. Sem ele, o limite de todo mês. */
  month?: string;
  /** Em centavos; null tira o limite. */
  amount: number | null;
}

/**
 * Define quanto o usuário quer gastar no máximo por mês (ex.: ganha R$ 5.500 e quer gastar até R$ 4.000).
 * Devolve os limites que passam a valer no mês informado (ou só o de todo mês).
 */
@injectable()
export class SetSpendingLimitUseCase {
  constructor(private spendingLimitsRepository: SpendingLimitsRepository) {}

  async execute({ userId, month, amount }: SetSpendingLimitUseCaseRequest): Promise<
    Either<never, { spendingLimit: MonthSpendingLimits | Pick<MonthSpendingLimits, 'default'> }>
  > {
    if (month) {
      await this.spendingLimitsRepository.setForMonth(userId, month, amount);
      return right({ spendingLimit: await this.spendingLimitsRepository.findForMonth(userId, month) });
    }

    await this.spendingLimitsRepository.setDefault(userId, amount);
    return right({ spendingLimit: { default: amount } });
  }
}
