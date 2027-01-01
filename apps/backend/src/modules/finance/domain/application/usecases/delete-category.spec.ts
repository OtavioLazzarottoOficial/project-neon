import { makeCategory } from '@test/finance/factories/make-category';
import { makeRecurrence } from '@test/finance/factories/make-recurrence';
import { makeTransaction } from '@test/finance/factories/make-transaction';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { InMemoryRecurrencesRepository } from '@test/finance/inMemory/repositories/in-memory-recurrences-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteCategoryUseCase } from '@/modules/finance/domain/application/usecases/delete-category';
import { CategoryInUseError } from '@/modules/finance/domain/application/usecases/errors/category-in-use-error';

let categoriesRepository: InMemoryCategoriesRepository;
let transactionsRepository: InMemoryTransactionsRepository;
let recurrencesRepository: InMemoryRecurrencesRepository;
let sut: DeleteCategoryUseCase;
const userId = new UniqueEntityID('user-1');

describe('Delete Category', () => {
  beforeEach(() => {
    categoriesRepository = new InMemoryCategoriesRepository();
    transactionsRepository = new InMemoryTransactionsRepository();
    recurrencesRepository = new InMemoryRecurrencesRepository();
    sut = new DeleteCategoryUseCase(categoriesRepository, transactionsRepository, recurrencesRepository);
  });

  it('should delete a category without transactions', async () => {
    const category = makeCategory({ userId });
    categoriesRepository.items.push(category);

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(categoriesRepository.items).toHaveLength(0);
  });

  it('should not delete a category that has transactions', async () => {
    const category = makeCategory({ userId });
    categoriesRepository.items.push(category);
    transactionsRepository.items.push(makeTransaction({ userId, categoryId: category.id }));

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString() });

    expect(result.value).toBeInstanceOf(CategoryInUseError);
    expect(categoriesRepository.items).toHaveLength(1);
  });

  it('should not delete a category of another user', async () => {
    const category = makeCategory({ userId: new UniqueEntityID('user-2') });
    categoriesRepository.items.push(category);

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString() });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(categoriesRepository.items).toHaveLength(1);
  });

  it('should not delete a category used by a recurrence', async () => {
    const category = makeCategory({ userId });
    categoriesRepository.items.push(category);
    recurrencesRepository.items.push(makeRecurrence({ userId, categoryId: category.id }));

    const result = await sut.execute({ userId: 'user-1', categoryId: category.id.toString() });

    expect(result.value).toBeInstanceOf(CategoryInUseError);
    expect(categoriesRepository.items).toHaveLength(1);
  });
});
