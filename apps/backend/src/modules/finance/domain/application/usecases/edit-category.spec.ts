import { makeCategory } from '@test/finance/factories/make-category';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { EditCategoryUseCase } from '@/modules/finance/domain/application/usecases/edit-category';
import { BudgetNotAllowedError } from '@/modules/finance/domain/application/usecases/errors/budget-not-allowed-error';
import { CategoryAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/category-already-exists-error';

let categoriesRepository: InMemoryCategoriesRepository;
let sut: EditCategoryUseCase;
const userId = new UniqueEntityID('user-1');

describe('Edit Category', () => {
  beforeEach(() => {
    categoriesRepository = new InMemoryCategoriesRepository();
    sut = new EditCategoryUseCase(categoriesRepository);
  });

  it('should rename and recolor the category', async () => {
    const category = makeCategory({ userId, name: 'Pets', color: 'amber' });
    categoriesRepository.items.push(category);

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString(), name: 'Animais', color: 'teal' });

    expect(result.isRight()).toBe(true);
    expect(categoriesRepository.items[0]).toMatchObject({ name: 'Animais', color: 'teal' });
  });

  it('should allow keeping the same name', async () => {
    const category = makeCategory({ userId, name: 'Pets' });
    categoriesRepository.items.push(category);

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString(), name: 'Pets', color: 'red' });

    expect(result.isRight()).toBe(true);
  });

  it('should not allow a name already used by another category', async () => {
    const category = makeCategory({ userId, name: 'Pets' });
    categoriesRepository.items.push(category, makeCategory({ userId, name: 'Lazer' }));

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString(), name: 'lazer', color: 'red' });

    expect(result.value).toBeInstanceOf(CategoryAlreadyExistsError);
  });

  it('should not edit a category of another user', async () => {
    const category = makeCategory({ userId: new UniqueEntityID('user-2') });
    categoriesRepository.items.push(category);

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString(), name: 'X', color: 'red' });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it('should set, keep and remove the monthly budget', async () => {
    const category = makeCategory({ userId, name: 'Mercado' });
    categoriesRepository.items.push(category);
    const base = { userId: 'user-1', categoryId: category.id.toString(), name: 'Mercado', color: 'green' as const };

    await sut.execute({ ...base, monthlyBudget: 150000 });
    expect(category.monthlyBudget).toBe(150000);

    await sut.execute(base);
    expect(category.monthlyBudget).toBe(150000);

    await sut.execute({ ...base, monthlyBudget: null });
    expect(category.monthlyBudget).toBeNull();
  });

  it('should not set a budget on an income category', async () => {
    const category = makeCategory({ userId, name: 'Salário', type: TransactionType.INCOME });
    categoriesRepository.items.push(category);

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString(), name: 'Salário', color: 'green', monthlyBudget: 1000 });

    expect(result.value).toBeInstanceOf(BudgetNotAllowedError);
    expect(category.monthlyBudget).toBeNull();
  });
});
