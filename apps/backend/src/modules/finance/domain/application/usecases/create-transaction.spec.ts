import { makeAccount } from '@test/finance/factories/make-account';
import { makeCategory } from '@test/finance/factories/make-category';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { CreateTransactionUseCase } from '@/modules/finance/domain/application/usecases/create-transaction';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let categoriesRepository: InMemoryCategoriesRepository;
let transactionsRepository: InMemoryTransactionsRepository;
let accountsRepository: InMemoryAccountsRepository;
let account: Account;
let sut: CreateTransactionUseCase;
const userId = new UniqueEntityID('user-1');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Create Transaction', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    categoriesRepository = new InMemoryCategoriesRepository();
    transactionsRepository = new InMemoryTransactionsRepository();
    sut = new CreateTransactionUseCase(categoriesRepository, transactionsRepository, accountsRepository);
    account = makeAccount({ userId });
    accountsRepository.items.push(account);
  });

  it('should create a single transaction', async () => {
    const category = makeCategory({ userId });
    categoriesRepository.items.push(category);

    const result = await sut.execute({
      userId: 'user-1',
      categoryId: category.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.EXPENSE,
      description: 'Mercado do mês',
      amount: 45090,
      date: day('2026-12-05'),
      installments: 1,
    });

    expect(result.isRight()).toBe(true);
    expect(transactionsRepository.items).toHaveLength(1);
    expect(transactionsRepository.items[0]).toMatchObject({ amount: 45090, installment: null, date: day('2026-12-05') });
  });

  it('should split an installment purchase into one transaction per month', async () => {
    const category = makeCategory({ userId });
    categoriesRepository.items.push(category);

    await sut.execute({
      userId: 'user-1',
      categoryId: category.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.EXPENSE,
      description: 'Notebook',
      amount: 10000,
      date: day('2026-12-31'),
      installments: 3,
    });

    const items = transactionsRepository.items;
    expect(items.map((item) => item.amount)).toEqual([3334, 3333, 3333]);
    expect(items.map((item) => item.date)).toEqual([day('2026-12-31'), day('2027-01-31'), day('2027-02-28')]);
    expect(items.map((item) => item.installment?.number)).toEqual([1, 2, 3]);
    expect(items.every((item) => item.installment?.total === 3)).toBe(true);
    expect(new Set(items.map((item) => item.installment?.groupId.toString())).size).toBe(1);
  });

  it('should not accept a category of another type or of another user', async () => {
    const income = makeCategory({ userId, type: TransactionType.INCOME });
    const foreign = makeCategory({ userId: new UniqueEntityID('user-2') });
    categoriesRepository.items.push(income, foreign);

    for (const category of [income, foreign]) {
      const result = await sut.execute({
        userId: 'user-1',
        categoryId: category.id.toString(),
        accountId: account.id.toString(),
        type: TransactionType.EXPENSE,
        description: 'X',
        amount: 100,
        date: day('2026-12-01'),
        installments: 1,
      });
      expect(result.value).toBeInstanceOf(InvalidCategoryError);
    }
    expect(transactionsRepository.items).toHaveLength(0);
  });

  it('should refuse an account of another user', async () => {
    const category = makeCategory({ userId });
    const foreignAccount = makeAccount();
    categoriesRepository.items.push(category);
    accountsRepository.items.push(foreignAccount);

    const result = await sut.execute({
      userId: 'user-1',
      categoryId: category.id.toString(),
      accountId: foreignAccount.id.toString(),
      type: TransactionType.EXPENSE,
      description: 'Mercado',
      amount: 1000,
      date: day('2026-12-05'),
      installments: 1,
    });

    expect(result.value).toBeInstanceOf(InvalidAccountError);
    expect(transactionsRepository.items).toHaveLength(0);
  });

  it('should put every installment in the chosen account', async () => {
    const category = makeCategory({ userId });
    categoriesRepository.items.push(category);

    await sut.execute({
      userId: 'user-1',
      categoryId: category.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.EXPENSE,
      description: 'Geladeira',
      amount: 300000,
      date: day('2026-12-05'),
      installments: 3,
    });

    expect(transactionsRepository.items.every((item) => item.accountId.equals(account.id))).toBe(true);
  });
});
