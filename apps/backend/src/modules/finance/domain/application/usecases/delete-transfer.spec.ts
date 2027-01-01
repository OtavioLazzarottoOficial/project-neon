import { makeTransfer } from '@test/finance/factories/make-transfer';
import { InMemoryTransfersRepository } from '@test/finance/inMemory/repositories/in-memory-transfers-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteTransferUseCase } from '@/modules/finance/domain/application/usecases/delete-transfer';

let transfersRepository: InMemoryTransfersRepository;
let sut: DeleteTransferUseCase;

describe('Delete Transfer', () => {
  beforeEach(() => {
    transfersRepository = new InMemoryTransfersRepository();
    sut = new DeleteTransferUseCase(transfersRepository);
  });

  it('should delete a transfer of the user, but not of another user', async () => {
    const mine = makeTransfer({ userId: new UniqueEntityID('user-1') });
    const foreign = makeTransfer();
    transfersRepository.items.push(mine, foreign);

    const deleted = await sut.execute({ userId: 'user-1', transferId: mine.id.toString() });
    const notMine = await sut.execute({ userId: 'user-1', transferId: foreign.id.toString() });

    expect(deleted.isRight()).toBe(true);
    expect(notMine.value).toBeInstanceOf(ResourceNotFoundError);
    expect(transfersRepository.items).toEqual([foreign]);
  });
});
