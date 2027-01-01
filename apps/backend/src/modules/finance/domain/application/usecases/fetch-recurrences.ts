import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';

type FetchRecurrencesUseCaseResponse = Either<never, { recurrences: Recurrence[] }>;

@injectable()
export class FetchRecurrencesUseCase {
  constructor(private recurrencesRepository: RecurrencesRepository) {}

  async execute({ userId }: { userId: string }): Promise<FetchRecurrencesUseCaseResponse> {
    const recurrences = await this.recurrencesRepository.findManyByUserId(userId);
    return right({ recurrences });
  }
}
