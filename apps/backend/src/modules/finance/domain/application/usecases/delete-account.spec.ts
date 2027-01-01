import { makeAccount } from '@test/finance/factories/make-account';
import { makeRecurrence } from '@test/finance/factories/make-recurrence';
import { makeTransaction } from '@test/finance/factories/make-transaction';
import { makeTransfer } from '@test/finance/factories/make-transfer';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { InMemoryRecurrencesRepository } from '@test/finance/inMemory/repositories/in-memory-recurrences-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { InMemoryTransfersRepository } from '@test/finance/inMemory/repositories/in-memory-transfers-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteAccountUseCase } from '@/modules/finance/domain/application/usecases/delete-account';
import { AccountInUseError } from '@/modules/finance/domain/application/usecases/errors/account-in-use-error';

let accountsRepository: InMemoryAccountsRepository;
let transactionsRepository: InMemoryTransactionsRepository;
let recurrencesRepository: InMemoryRecurrencesRepository;
let transfersRepository: InMemoryTransfersRepository;
let sut: DeleteAccountUseCase;
const userId = new UniqueEntityID('user-1');

describe('Delete Account', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    transactionsRepository = new InMemoryTransactionsRepository();
    recurrencesRepository = new InMemoryRecurrencesRepository();
    transfersRepository = new InMemoryTransfersRepository();
    sut = new DeleteAccountUseCase(accountsRepository, transactionsRepository, recurrencesRepository, transfersRepository);
  });

  it('should delete an account without use', async () => {
    const account = makeAccount({ userId });
    accountsRepository.items.push(account);

    const result = await sut.execute({ userId: 'user-1', accountId: account.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(accountsRepository.items).toHaveLength(0);
  });

  it('should refuse an account with transactions, recurrences or transfers', async () => {
    const withTransaction = makeAccount({ userId });
    const withRecurrence = makeAccount({ userId });
    const withTransfer = makeAccount({ userId });
    accountsRepository.items.push(withTransaction, withRecurrence, withTransfer);
    transactionsRepository.items.push(makeTransaction({ userId, accountId: withTransaction.id }));
    recurrencesRepository.items.push(makeRecurrence({ userId, accountId: withRecurrence.id }));
    transfersRepository.items.push(makeTransfer({ userId, toAccountId: withTransfer.id }));

    for (const account of [withTransaction, withRecurrence, withTransfer]) {
      const result = await sut.execute({ userId: 'user-1', accountId: account.id.toString() });
      expect(result.value).toBeInstanceOf(AccountInUseError);
    }
    expect(accountsRepository.items).toHaveLength(3);
  });

  it('should not delete an account of another user', async () => {
    const foreign = makeAccount();
    accountsRepository.items.push(foreign);

    const result = await sut.execute({ userId: 'user-1', accountId: foreign.id.toString() });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(accountsRepository.items).toHaveLength(1);
  });
});
