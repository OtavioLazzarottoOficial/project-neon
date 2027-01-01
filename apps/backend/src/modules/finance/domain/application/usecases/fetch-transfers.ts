import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { TransfersRepository } from '@/modules/finance/domain/application/repositories/transfers-repository';
import { monthRange } from '@/modules/finance/domain/application/utils/calendar';
import { Transfer } from '@/modules/finance/domain/enterprise/entities/transfer';

@injectable()
export class FetchTransfersUseCase {
  constructor(private transfersRepository: TransfersRepository) {}

  /** Transferências do mês ("2026-12"), da mais nova para a mais antiga. */
  async execute({ userId, month }: { userId: string; month: string }): Promise<Either<never, { transfers: Transfer[] }>> {
    const transfers = await this.transfersRepository.findManyByPeriod({ userId, ...monthRange(month) });
    return right({ transfers });
  }
}
