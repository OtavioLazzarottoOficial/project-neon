import { makeAccount } from '@test/finance/factories/make-account';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { InMemoryTransfersRepository } from '@test/finance/inMemory/repositories/in-memory-transfers-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { CreateTransferUseCase } from '@/modules/finance/domain/application/usecases/create-transfer';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { SameAccountTransferError } from '@/modules/finance/domain/application/usecases/errors/same-account-transfer-error';

let accountsRepository: InMemoryAccountsRepository;
let transfersRepository: InMemoryTransfersRepository;
let sut: CreateTransferUseCase;
const userId = new UniqueEntityID('user-1');
const date = new Date('2026-12-20T00:00:00.000Z');

describe('Create Transfer', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    transfersRepository = new InMemoryTransfersRepository();
    sut = new CreateTransferUseCase(accountsRepository, transfersRepository);
  });

  it('should move money between two accounts of the user', async () => {
    const bank = makeAccount({ userId });
    const wallet = makeAccount({ userId });
    accountsRepository.items.push(bank, wallet);

    const result = await sut.execute({
      userId: 'user-1',
      fromAccountId: bank.id.toString(),
      toAccountId: wallet.id.toString(),
      amount: 20000,
      date,
      description: 'Saque',
    });

    expect(result.isRight()).toBe(true);
    expect(transfersRepository.items[0]).toMatchObject({ amount: 20000, description: 'Saque' });
  });

  it('should refuse the same account and an account of another user', async () => {
    const bank = makeAccount({ userId });
    const foreign = makeAccount();
    accountsRepository.items.push(bank, foreign);
    const base = { userId: 'user-1', fromAccountId: bank.id.toString(), amount: 100, date };

    const same = await sut.execute({ ...base, toAccountId: bank.id.toString() });
    const notMine = await sut.execute({ ...base, toAccountId: foreign.id.toString() });

    expect(same.value).toBeInstanceOf(SameAccountTransferError);
    expect(notMine.value).toBeInstanceOf(InvalidAccountError);
    expect(transfersRepository.items).toHaveLength(0);
  });
});
