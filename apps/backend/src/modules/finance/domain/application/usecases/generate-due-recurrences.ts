import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { generateDueTransactions } from '@/modules/finance/domain/application/utils/recurrence-schedule';

interface GenerateDueRecurrencesUseCaseRequest {
  userId: string;
  /** Hoje, meia-noite UTC. */
  today: Date;
}

type GenerateDueRecurrencesUseCaseResponse = Either<never, { created: number }>;

/**
 * Cria os lançamentos das recorrências do usuário que já chegaram. Roda antes de
 * mostrar lançamentos e o painel, então ninguém precisa de um agendador rodando.
 * Pode rodar duas vezes ao mesmo tempo: o índice único (recorrência, data) evita duplicar.
 */
@injectable()
export class GenerateDueRecurrencesUseCase {
  constructor(
    private recurrencesRepository: RecurrencesRepository,
    private transactionsRepository: TransactionsRepository,
  ) {}

  async execute({ userId, today }: GenerateDueRecurrencesUseCaseRequest): Promise<GenerateDueRecurrencesUseCaseResponse> {
    const due = await this.recurrencesRepository.findDueByUserId(userId, today);
    let created = 0;

    for (const recurrence of due) {
      const transactions = generateDueTransactions(recurrence, today);
      await this.transactionsRepository.createMany(transactions);
      await this.recurrencesRepository.save(recurrence);
      created += transactions.length;
    }

    return right({ created });
  }
}
