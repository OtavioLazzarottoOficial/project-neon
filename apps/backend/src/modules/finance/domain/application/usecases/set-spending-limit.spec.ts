import { InMemorySpendingLimitsRepository } from '@test/finance/inMemory/repositories/in-memory-spending-limits-repository';
import { SetSpendingLimitUseCase } from '@/modules/finance/domain/application/usecases/set-spending-limit';

let spendingLimitsRepository: InMemorySpendingLimitsRepository;
let sut: SetSpendingLimitUseCase;

describe('Set Spending Limit', () => {
  beforeEach(() => {
    spendingLimitsRepository = new InMemorySpendingLimitsRepository();
    sut = new SetSpendingLimitUseCase(spendingLimitsRepository);
  });

  it('should set the limit of every month and another one for a single month', async () => {
    await sut.execute({ userId: 'user-1', amount: 400000 });
    const december = await sut.execute({ userId: 'user-1', month: '2026-12', amount: 500000 });

    expect(december.value.spendingLimit).toEqual({ default: 400000, month: 500000 });
    expect(await spendingLimitsRepository.findForMonth('user-1', '2027-01')).toEqual({ default: 400000, month: null });
  });

  it('should remove a limit with null', async () => {
    await sut.execute({ userId: 'user-1', amount: 400000 });
    await sut.execute({ userId: 'user-1', month: '2026-12', amount: 500000 });

    await sut.execute({ userId: 'user-1', month: '2026-12', amount: null });
    await sut.execute({ userId: 'user-1', amount: null });

    expect(await spendingLimitsRepository.findForMonth('user-1', '2026-12')).toEqual({ default: null, month: null });
  });
});
