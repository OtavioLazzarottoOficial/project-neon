import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';

/** Para a recorrência: não gera mais lançamentos. Os já gerados continuam na lista. */
@injectable()
export class DeleteRecurrenceUseCase {
  constructor(private recurrencesRepository: RecurrencesRepository) {}

  async execute({ userId, recurrenceId }: { userId: string; recurrenceId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const recurrence = await this.recurrencesRepository.findById(recurrenceId);

    if (!recurrence || !recurrence.isOwnedBy(userId)) {
      return left(new ResourceNotFoundError());
    }

    await this.recurrencesRepository.delete(recurrence);

    return right(null);
  }
}
