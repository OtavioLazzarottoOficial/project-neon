import { makeCategory } from '@test/finance/factories/make-category';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { CreateCategoryUseCase } from '@/modules/finance/domain/application/usecases/create-category';
import { BudgetNotAllowedError } from '@/modules/finance/domain/application/usecases/errors/budget-not-allowed-error';
import { CategoryAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/category-already-exists-error';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let categoriesRepository: InMemoryCategoriesRepository;
let sut: CreateCategoryUseCase;

describe('Create Category', () => {
  beforeEach(() => {
    categoriesRepository = new InMemoryCategoriesRepository();
    sut = new CreateCategoryUseCase(categoriesRepository);
  });

  it('should create a category for the user', async () => {
    const result = await sut.execute({ userId: 'user-1', name: 'Pets', type: TransactionType.EXPENSE, color: 'amber' });

    expect(result.isRight()).toBe(true);
    expect(categoriesRepository.items[0]).toMatchObject({ name: 'Pets', type: 'EXPENSE', color: 'amber' });
    expect(categoriesRepository.items[0].isOwnedBy('user-1')).toBe(true);
  });

  it('should not allow two categories with the same name and type (ignoring case)', async () => {
    categoriesRepository.items.push(makeCategory({ userId: new UniqueEntityID('user-1'), name: 'Pets' }));

    const result = await sut.execute({ userId: 'user-1', name: 'pets', type: TransactionType.EXPENSE, color: 'red' });

    expect(result.value).toBeInstanceOf(CategoryAlreadyExistsError);
  });

  it('should allow the same name in another type or for another user', async () => {
    categoriesRepository.items.push(makeCategory({ userId: new UniqueEntityID('user-1'), name: 'Outros' }));

    const otherType = await sut.execute({ userId: 'user-1', name: 'Outros', type: TransactionType.INCOME, color: 'slate' });
    const otherUser = await sut.execute({ userId: 'user-2', name: 'Outros', type: TransactionType.EXPENSE, color: 'slate' });

    expect(otherType.isRight()).toBe(true);
    expect(otherUser.isRight()).toBe(true);
  });

  it('should create an expense category with a monthly budget, but not an income one', async () => {
    const expense = await sut.execute({ userId: 'user-1', name: 'Mercado', type: TransactionType.EXPENSE, color: 'green', monthlyBudget: 150000 });
    const income = await sut.execute({ userId: 'user-1', name: 'Bônus', type: TransactionType.INCOME, color: 'green', monthlyBudget: 150000 });

    expect(expense.isRight() && expense.value.category.monthlyBudget).toBe(150000);
    expect(income.value).toBeInstanceOf(BudgetNotAllowedError);
    expect(categoriesRepository.items).toHaveLength(1);
  });
});
