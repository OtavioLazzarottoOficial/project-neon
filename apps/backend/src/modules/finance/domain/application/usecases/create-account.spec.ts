import { makeAccount } from '@test/finance/factories/make-account';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { CreateAccountUseCase } from '@/modules/finance/domain/application/usecases/create-account';
import { AccountAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/account-already-exists-error';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';

let accountsRepository: InMemoryAccountsRepository;
let sut: CreateAccountUseCase;

describe('Create Account', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    sut = new CreateAccountUseCase(accountsRepository);
  });

  it('should create an account, which may start negative', async () => {
    const result = await sut.execute({
      userId: 'user-1',
      name: 'Cartão Nubank',
      type: AccountType.CREDIT_CARD,
      color: 'violet',
      initialBalance: -120000,
    });

    expect(result.isRight()).toBe(true);
    expect(accountsRepository.items[0]).toMatchObject({ name: 'Cartão Nubank', initialBalance: -120000 });
  });

  it('should refuse a repeated name of the same user, ignoring case', async () => {
    accountsRepository.items.push(makeAccount({ userId: new UniqueEntityID('user-1'), name: 'Carteira' }));
    // Outro usuário pode ter uma conta com o mesmo nome
    accountsRepository.items.push(makeAccount({ name: 'Poupança' }));

    const repeated = await sut.execute({
      userId: 'user-1',
      name: 'carteira',
      type: AccountType.CASH,
      color: 'green',
      initialBalance: 0,
    });
    const otherUserName = await sut.execute({
      userId: 'user-1',
      name: 'Poupança',
      type: AccountType.SAVINGS,
      color: 'sky',
      initialBalance: 0,
    });

    expect(repeated.value).toBeInstanceOf(AccountAlreadyExistsError);
    expect(otherUserName.isRight()).toBe(true);
  });
});
