import { makeCategory } from '@test/finance/factories/make-category';
import { InMemoryCategoriesRepository } from '@test/finance/inMemory/repositories/in-memory-categories-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { FetchCategoriesUseCase } from '@/modules/finance/domain/application/usecases/fetch-categories';
import { DEFAULT_CATEGORIES } from '@/modules/finance/domain/application/utils/default-categories';

let categoriesRepository: InMemoryCategoriesRepository;
let sut: FetchCategoriesUseCase;

describe('Fetch Categories', () => {
  beforeEach(() => {
    categoriesRepository = new InMemoryCategoriesRepository();
    sut = new FetchCategoriesUseCase(categoriesRepository);
  });

  it('should create the default categories for a user without any', async () => {
    const result = await sut.execute({ userId: 'user-1' });

    expect(result.isRight()).toBe(true);
    expect(result.value?.categories).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(categoriesRepository.items.every((item) => item.isOwnedBy('user-1'))).toBe(true);
  });

  it('should return only the categories of the user, without creating defaults', async () => {
    categoriesRepository.items.push(
      makeCategory({ userId: new UniqueEntityID('user-1'), name: 'Pets' }),
      makeCategory({ userId: new UniqueEntityID('user-2'), name: 'Viagem' }),
    );

    const result = await sut.execute({ userId: 'user-1' });

    expect(result.value?.categories.map((item) => item.name)).toEqual(['Pets']);
    expect(categoriesRepository.items).toHaveLength(2);
  });
});
