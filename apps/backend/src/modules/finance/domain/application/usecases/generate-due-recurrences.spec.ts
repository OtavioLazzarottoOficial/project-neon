import { makeRecurrence } from '@test/finance/factories/make-recurrence';
import { InMemoryRecurrencesRepository } from '@test/finance/inMemory/repositories/in-memory-recurrences-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { GenerateDueRecurrencesUseCase } from '@/modules/finance/domain/application/usecases/generate-due-recurrences';

let recurrencesRepository: InMemoryRecurrencesRepository;
let transactionsRepository: InMemoryTransactionsRepository;
let sut: GenerateDueRecurrencesUseCase;
const userId = new UniqueEntityID('user-1');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Generate Due Recurrences', () => {
  beforeEach(() => {
    recurrencesRepository = new InMemoryRecurrencesRepository();
    transactionsRepository = new InMemoryTransactionsRepository();
    sut = new GenerateDueRecurrencesUseCase(recurrencesRepository, transactionsRepository);
  });

  it('should create the transactions that arrived, only for the user, only once', async () => {
    const rent = makeRecurrence({ userId, day: 10, nextDate: day('2027-01-10') });
    const gym = makeRecurrence({ userId, day: 20, nextDate: day('2027-01-20') });
    const foreign = makeRecurrence({ nextDate: day('2027-01-01') });
    recurrencesRepository.items.push(rent, gym, foreign);

    const first = await sut.execute({ userId: 'user-1', today: day('2027-01-15') });
    const again = await sut.execute({ userId: 'user-1', today: day('2027-01-15') });

    expect(first.value?.created).toBe(1);
    expect(again.value?.created).toBe(0);
    expect(transactionsRepository.items).toHaveLength(1);
    expect(transactionsRepository.items[0].recurrenceId?.equals(rent.id)).toBe(true);
    expect(rent.nextDate).toEqual(day('2027-02-10'));
    expect(gym.nextDate).toEqual(day('2027-01-20'));
  });
});
