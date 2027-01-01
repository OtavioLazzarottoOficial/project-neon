import { makeTransaction } from '@test/finance/factories/make-transaction';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteTransactionUseCase } from '@/modules/finance/domain/application/usecases/delete-transaction';

let transactionsRepository: InMemoryTransactionsRepository;
let sut: DeleteTransactionUseCase;
const userId = new UniqueEntityID('user-1');

function makeInstallments() {
  const groupId = new UniqueEntityID();
  return [1, 2, 3].map((number) => makeTransaction({ userId, installment: { groupId, number, total: 3 } }));
}

describe('Delete Transaction', () => {
  beforeEach(() => {
    transactionsRepository = new InMemoryTransactionsRepository();
    sut = new DeleteTransactionUseCase(transactionsRepository);
  });

  it('should delete only the chosen installment', async () => {
    const installments = makeInstallments();
    transactionsRepository.items.push(...installments);

    await sut.execute({ userId: 'user-1', transactionId: installments[1].id.toString(), scope: 'single' });

    expect(transactionsRepository.items.map((item) => item.installment?.number)).toEqual([1, 3]);
  });

  it('should delete all installments of the purchase', async () => {
    const other = makeTransaction({ userId });
    const installments = makeInstallments();
    transactionsRepository.items.push(other, ...installments);

    await sut.execute({ userId: 'user-1', transactionId: installments[0].id.toString(), scope: 'all' });

    expect(transactionsRepository.items).toEqual([other]);
  });

  it('should not delete a transaction of another user', async () => {
    const transaction = makeTransaction({ userId: new UniqueEntityID('user-2') });
    transactionsRepository.items.push(transaction);

    const result = await sut.execute({ userId: 'user-1', transactionId: transaction.id.toString(), scope: 'single' });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(transactionsRepository.items).toHaveLength(1);
  });
});
