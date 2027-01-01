import { makeAccount } from '@test/finance/factories/make-account';
import { makeCategory } from '@test/finance/factories/make-category';
import { makeTransaction } from '@test/finance/factories/make-transaction';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditTransactionUseCase } from '@/modules/finance/domain/application/usecases/edit-transaction';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let categoriesRepository: InMemoryCategoriesRepository;
let transactionsRepository: InMemoryTransactionsRepository;
let accountsRepository: InMemoryAccountsRepository;
let account: Account;
let sut: EditTransactionUseCase;
const userId = new UniqueEntityID('user-1');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Edit Transaction', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    categoriesRepository = new InMemoryCategoriesRepository();
    transactionsRepository = new InMemoryTransactionsRepository();
    sut = new EditTransactionUseCase(categoriesRepository, transactionsRepository, accountsRepository);
    account = makeAccount({ userId });
    accountsRepository.items.push(account);
  });

  it('should edit the transaction, including changing it to income', async () => {
    const salary = makeCategory({ userId, type: TransactionType.INCOME });
    categoriesRepository.items.push(salary);
    const transaction = makeTransaction({ userId });
    transactionsRepository.items.push(transaction);

    const result = await sut.execute({
      userId: 'user-1',
      transactionId: transaction.id.toString(),
      categoryId: salary.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.INCOME,
      description: 'Salário',
      amount: 700000,
      date: day('2026-12-01'),
    });

    expect(result.isRight()).toBe(true);
    expect(transactionsRepository.items[0]).toMatchObject({ type: 'INCOME', description: 'Salário', amount: 700000 });
    expect(transactionsRepository.items[0].categoryId.equals(salary.id)).toBe(true);
  });

  it('should not edit a transaction of another user', async () => {
    const category = makeCategory({ userId });
    categoriesRepository.items.push(category);
    const transaction = makeTransaction({ userId: new UniqueEntityID('user-2') });
    transactionsRepository.items.push(transaction);

    const result = await sut.execute({
      userId: 'user-1',
      transactionId: transaction.id.toString(),
      categoryId: category.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.EXPENSE,
      description: 'X',
      amount: 1,
      date: day('2026-12-01'),
    });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it('should not accept a category of the other type', async () => {
    const income = makeCategory({ userId, type: TransactionType.INCOME });
    categoriesRepository.items.push(income);
    const transaction = makeTransaction({ userId });
    transactionsRepository.items.push(transaction);

    const result = await sut.execute({
      userId: 'user-1',
      transactionId: transaction.id.toString(),
      categoryId: income.id.toString(),
      accountId: account.id.toString(),
      type: TransactionType.EXPENSE,
      description: 'X',
      amount: 1,
      date: day('2026-12-01'),
    });

    expect(result.value).toBeInstanceOf(InvalidCategoryError);
  });
});
