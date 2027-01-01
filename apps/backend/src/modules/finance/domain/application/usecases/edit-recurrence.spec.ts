import { makeAccount } from '@test/finance/factories/make-account';
import { makeCategory } from '@test/finance/factories/make-category';
import { makeRecurrence } from '@test/finance/factories/make-recurrence';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { InMemoryRecurrencesRepository } from '@test/finance/inMemory/repositories/in-memory-recurrences-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditRecurrenceUseCase } from '@/modules/finance/domain/application/usecases/edit-recurrence';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let categoriesRepository: InMemoryCategoriesRepository;
let recurrencesRepository: InMemoryRecurrencesRepository;
let accountsRepository: InMemoryAccountsRepository;
let account: Account;
let sut: EditRecurrenceUseCase;
const userId = new UniqueEntityID('user-1');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Edit Recurrence', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    categoriesRepository = new InMemoryCategoriesRepository();
    recurrencesRepository = new InMemoryRecurrencesRepository();
    sut = new EditRecurrenceUseCase(categoriesRepository, recurrencesRepository, accountsRepository);
    account = makeAccount({ userId });
    accountsRepository.items.push(account);
  });

  it('should change the next transactions, keeping the month of the next one', async () => {
    const category = makeCategory({ userId });
    const recurrence = makeRecurrence({ userId, day: 10, nextDate: day('2027-02-10') });
    categoriesRepository.items.push(category);
    recurrencesRepository.items.push(recurrence);

    const result = await sut.execute({
      userId: 'user-1',
      recurrenceId: recurrence.id.toString(),
      categoryId: category.id.toString(),
      accountId: account.id.toString(),
      description: 'Academia',
      amount: 12000,
      day: 31,
    });

    expect(result.isRight()).toBe(true);
    expect(recurrence).toMatchObject({ description: 'Academia', amount: 12000, day: 31, nextDate: day('2027-02-28') });
    expect(recurrence.categoryId.equals(category.id)).toBe(true);
  });

  it('should not edit a recurrence of another user, nor use a category of the other type', async () => {
    const income = makeCategory({ userId, type: TransactionType.INCOME });
    const mine = makeRecurrence({ userId });
    const foreign = makeRecurrence();
    categoriesRepository.items.push(income);
    recurrencesRepository.items.push(mine, foreign);
    const base = {
      userId: 'user-1',
      categoryId: income.id.toString(),
      accountId: account.id.toString(),
      description: 'X',
      amount: 1,
      day: 1,
    };

    const notMine = await sut.execute({ ...base, recurrenceId: foreign.id.toString() });
    const wrongType = await sut.execute({ ...base, recurrenceId: mine.id.toString() });

    expect(notMine.value).toBeInstanceOf(ResourceNotFoundError);
    expect(wrongType.value).toBeInstanceOf(InvalidCategoryError);
  });
});
