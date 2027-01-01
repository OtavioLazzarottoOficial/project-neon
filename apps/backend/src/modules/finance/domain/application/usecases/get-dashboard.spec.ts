import { makeTransaction } from '@test/finance/factories/make-transaction';
import { InMemorySpendingLimitsRepository } from '@test/finance/inMemory/repositories/in-memory-spending-limits-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { GetDashboardUseCase } from '@/modules/finance/domain/application/usecases/get-dashboard';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let transactionsRepository: InMemoryTransactionsRepository;
let spendingLimitsRepository: InMemorySpendingLimitsRepository;
let sut: GetDashboardUseCase;
const userId = new UniqueEntityID('user-1');
const food = new UniqueEntityID('food');
const home = new UniqueEntityID('home');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Get Dashboard', () => {
  beforeEach(() => {
    transactionsRepository = new InMemoryTransactionsRepository();
    spendingLimitsRepository = new InMemorySpendingLimitsRepository();
    sut = new GetDashboardUseCase(transactionsRepository, spendingLimitsRepository);
  });

  it('should total the month, group the expenses by category and keep six months of history', async () => {
    transactionsRepository.items.push(
      makeTransaction({ userId, amount: 500000, type: TransactionType.INCOME, date: day('2026-12-05') }),
      makeTransaction({ userId, amount: 30000, categoryId: food, date: day('2026-12-10') }),
      makeTransaction({ userId, amount: 20000, categoryId: food, date: day('2026-12-31') }),
      makeTransaction({ userId, amount: 150000, categoryId: home, date: day('2026-12-01') }),
      makeTransaction({ userId, amount: 40000, categoryId: food, date: day('2026-10-15') }),
      // Fora do período ou de outro usuário: não contam
      makeTransaction({ userId, amount: 1, date: day('2026-06-30') }),
      makeTransaction({ userId, amount: 1, date: day('2027-01-01') }),
      makeTransaction({ userId: new UniqueEntityID('user-2'), amount: 1, date: day('2026-12-10') }),
    );

    const result = await sut.execute({ userId: 'user-1', month: '2026-12' });

    expect(result.value?.summary).toEqual({ income: 500000, expense: 200000, balance: 300000 });
    expect(result.value?.expensesByCategory).toEqual([
      { categoryId: 'home', amount: 150000 },
      { categoryId: 'food', amount: 50000 },
    ]);
    expect(result.value?.history).toEqual([
      { month: '2026-07', income: 0, expense: 0 },
      { month: '2026-08', income: 0, expense: 0 },
      { month: '2026-09', income: 0, expense: 0 },
      { month: '2026-10', income: 0, expense: 40000 },
      { month: '2026-11', income: 0, expense: 0 },
      { month: '2026-12', income: 500000, expense: 200000 },
    ]);
  });

  it('should cross the year when the history starts in the previous one', async () => {
    const result = await sut.execute({ userId: 'user-1', month: '2027-02' });

    expect(result.value?.history.map((item) => item.month)).toEqual([
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
    expect(result.value?.expensesByCategory).toEqual([]);
  });

  it('should return the limit of every month and the one of the chosen month', async () => {
    await spendingLimitsRepository.setDefault('user-1', 400000);
    await spendingLimitsRepository.setForMonth('user-1', '2026-12', 500000);

    const december = await sut.execute({ userId: 'user-1', month: '2026-12' });
    const january = await sut.execute({ userId: 'user-1', month: '2027-01' });
    const otherUser = await sut.execute({ userId: 'user-2', month: '2026-12' });

    expect(december.value.spendingLimit).toEqual({ default: 400000, month: 500000 });
    expect(january.value.spendingLimit).toEqual({ default: 400000, month: null });
    expect(otherUser.value.spendingLimit).toEqual({ default: null, month: null });
  });
});
