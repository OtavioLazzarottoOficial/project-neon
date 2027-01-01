import { makeAccount } from '@test/finance/factories/make-account';
import { makeCategory } from '@test/finance/factories/make-category';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { InMemoryRecurrencesRepository } from '@test/finance/inMemory/repositories/in-memory-recurrences-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { CreateRecurrenceUseCase } from '@/modules/finance/domain/application/usecases/create-recurrence';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let categoriesRepository: InMemoryCategoriesRepository;
let recurrencesRepository: InMemoryRecurrencesRepository;
let transactionsRepository: InMemoryTransactionsRepository;
let accountsRepository: InMemoryAccountsRepository;
let account: Account;
let sut: CreateRecurrenceUseCase;
const userId = new UniqueEntityID('user-1');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Create Recurrence', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    categoriesRepository = new InMemoryCategoriesRepository();
    recurrencesRepository = new InMemoryRecurrencesRepository();
    transactionsRepository = new InMemoryTransactionsRepository();
    sut = new CreateRecurrenceUseCase(
      categoriesRepository,
      recurrencesRepository,
      transactionsRepository,
      accountsRepository,
    );
    account = makeAccount({ userId });
    accountsRepository.items.push(account);
  });

  it('should create the recurrence and the transactions from the start until today', async () => {
    const salary = makeCategory({ userId, type: TransactionType.INCOME });
    categoriesRepository.items.push(salary);

    const result = await sut.execute({
      userId: 'user-1',
      categoryId: salary.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.INCOME,
      description: 'Salário',
      amount: 650000,
      startDate: day('2026-11-05'),
      today: day('2026-12-29'),
    });

    expect(result.isRight()).toBe(true);
    expect(recurrencesRepository.items[0]).toMatchObject({ day: 5, nextDate: day('2027-01-05') });
    expect(transactionsRepository.items.map((item) => item.date)).toEqual([day('2026-11-05'), day('2026-12-05')]);
  });

  it('should create nothing yet when it starts in the future', async () => {
    const rent = makeCategory({ userId });
    categoriesRepository.items.push(rent);

    await sut.execute({
      userId: 'user-1',
      categoryId: rent.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.EXPENSE,
      description: 'Aluguel',
      amount: 180000,
      startDate: day('2027-01-10'),
      today: day('2026-12-29'),
    });

    expect(recurrencesRepository.items[0].nextDate).toEqual(day('2027-01-10'));
    expect(transactionsRepository.items).toHaveLength(0);
  });

  it('should refuse a category of another user or of the other type', async () => {
    const mine = makeCategory({ userId, type: TransactionType.INCOME });
    const foreign = makeCategory();
    categoriesRepository.items.push(mine, foreign);
    const base = {
      userId: 'user-1',
      accountId: account.id.toString(),
      description: 'X',
      amount: 100,
      startDate: day('2026-12-01'),
      today: day('2026-12-29'),
    };

    const wrongType = await sut.execute({ ...base, categoryId: mine.id.toString(), type: TransactionType.EXPENSE });
    const notMine = await sut.execute({ ...base, categoryId: foreign.id.toString(), type: TransactionType.EXPENSE });

    expect(wrongType.value).toBeInstanceOf(InvalidCategoryError);
    expect(notMine.value).toBeInstanceOf(InvalidCategoryError);
    expect(recurrencesRepository.items).toHaveLength(0);
  });
});
