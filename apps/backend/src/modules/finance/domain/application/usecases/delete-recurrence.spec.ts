import { makeRecurrence } from '@test/finance/factories/make-recurrence';
import { InMemoryRecurrencesRepository } from '@test/finance/inMemory/repositories/in-memory-recurrences-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteRecurrenceUseCase } from '@/modules/finance/domain/application/usecases/delete-recurrence';
import { FetchRecurrencesUseCase } from '@/modules/finance/domain/application/usecases/fetch-recurrences';

let recurrencesRepository: InMemoryRecurrencesRepository;
const userId = new UniqueEntityID('user-1');

describe('Fetch and Delete Recurrences', () => {
  beforeEach(() => {
    recurrencesRepository = new InMemoryRecurrencesRepository();
  });

  it('should list only own recurrences and delete only own ones', async () => {
    const mine = makeRecurrence({ userId });
    const foreign = makeRecurrence();
    recurrencesRepository.items.push(mine, foreign);
    const fetch = new FetchRecurrencesUseCase(recurrencesRepository);
    const remove = new DeleteRecurrenceUseCase(recurrencesRepository);

    expect((await fetch.execute({ userId: 'user-1' })).value.recurrences).toEqual([mine]);
    expect((await remove.execute({ userId: 'user-1', recurrenceId: foreign.id.toString() })).value).toBeInstanceOf(
      ResourceNotFoundError,
    );
    expect((await remove.execute({ userId: 'user-1', recurrenceId: mine.id.toString() })).isRight()).toBe(true);
    expect(recurrencesRepository.items).toEqual([foreign]);
  });
});
