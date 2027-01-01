import { makeTransaction } from '@test/finance/factories/make-transaction';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { FetchTransactionsUseCase } from '@/modules/finance/domain/application/usecases/fetch-transactions';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let transactionsRepository: InMemoryTransactionsRepository;
let sut: FetchTransactionsUseCase;
const userId = new UniqueEntityID('user-1');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Fetch Transactions', () => {
  beforeEach(() => {
    transactionsRepository = new InMemoryTransactionsRepository();
    sut = new FetchTransactionsUseCase(transactionsRepository);

    const food = new UniqueEntityID('food');
    transactionsRepository.items.push(
      makeTransaction({ userId, amount: 500000, type: TransactionType.INCOME, date: day('2026-12-05') }),
      makeTransaction({ userId, amount: 30000, categoryId: food, date: day('2026-12-10') }),
      makeTransaction({ userId, amount: 12000, date: day('2026-12-31') }),
      makeTransaction({ userId, amount: 99999, date: day('2027-01-01') }),
      makeTransaction({ userId: new UniqueEntityID('user-2'), amount: 1, date: day('2026-12-10') }),
    );
  });

  it('should list the month of the user, newest first, with the month totals', async () => {
    const result = await sut.execute({ userId: 'user-1', month: '2026-12' });

    expect(result.value?.transactions.map((item) => item.amount)).toEqual([12000, 30000, 500000]);
    expect(result.value?.summary).toEqual({ income: 500000, expense: 42000, balance: 458000 });
  });

  it('should filter by type and category, keeping the totals of the whole month', async () => {
    const byType = await sut.execute({ userId: 'user-1', month: '2026-12', type: TransactionType.INCOME });
    const byCategory = await sut.execute({ userId: 'user-1', month: '2026-12', categoryId: 'food' });

    expect(byType.value?.transactions.map((item) => item.amount)).toEqual([500000]);
    expect(byCategory.value?.transactions.map((item) => item.amount)).toEqual([30000]);
    expect(byCategory.value?.summary.expense).toBe(42000);
  });
});
