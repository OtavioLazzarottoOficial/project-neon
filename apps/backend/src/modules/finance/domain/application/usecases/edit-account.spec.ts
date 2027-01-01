import { makeAccount } from '@test/finance/factories/make-account';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditAccountUseCase } from '@/modules/finance/domain/application/usecases/edit-account';
import { AccountAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/account-already-exists-error';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';

let accountsRepository: InMemoryAccountsRepository;
let sut: EditAccountUseCase;
const userId = new UniqueEntityID('user-1');
const data = { name: 'Banco', type: AccountType.CHECKING, color: 'indigo', initialBalance: 5000 } as const;

describe('Edit Account', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    sut = new EditAccountUseCase(accountsRepository);
  });

  it('should edit the account, keeping its own name allowed', async () => {
    const account = makeAccount({ userId, name: 'Banco' });
    accountsRepository.items.push(account);

    const result = await sut.execute({ userId: 'user-1', accountId: account.id.toString(), ...data });

    expect(result.isRight()).toBe(true);
    expect(account).toMatchObject({ name: 'Banco', initialBalance: 5000 });
  });

  it('should refuse the name of another account and an account of another user', async () => {
    const mine = makeAccount({ userId, name: 'Carteira' });
    accountsRepository.items.push(mine, makeAccount({ userId, name: 'Banco' }));
    const foreign = makeAccount();
    accountsRepository.items.push(foreign);

    const repeated = await sut.execute({ userId: 'user-1', accountId: mine.id.toString(), ...data });
    const notMine = await sut.execute({ userId: 'user-1', accountId: foreign.id.toString(), ...data });

    expect(repeated.value).toBeInstanceOf(AccountAlreadyExistsError);
    expect(notMine.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
