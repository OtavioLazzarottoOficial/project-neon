import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { DEFAULT_CATEGORIES } from '@/modules/finance/domain/application/utils/default-categories';
import { Category } from '@/modules/finance/domain/enterprise/entities/category';

interface FetchCategoriesUseCaseRequest {
  userId: string;
}

type FetchCategoriesUseCaseResponse = Either<never, { categories: Category[] }>;

@injectable()
export class FetchCategoriesUseCase {
  constructor(private categoriesRepository: CategoriesRepository) {}

  async execute({ userId }: FetchCategoriesUseCaseRequest): Promise<FetchCategoriesUseCaseResponse> {
    const categories = await this.categoriesRepository.findManyByUserId(userId);

    if (categories.length > 0) {
      return right({ categories });
    }

    // Usuário sem nenhuma categoria (conta nova ou apagou todas): começa com as padrão
    const defaults = DEFAULT_CATEGORIES.map((category) =>
      Category.create({ ...category, userId: new UniqueEntityID(userId) }),
    );
    await this.categoriesRepository.createMany(defaults);

    return right({ categories: await this.categoriesRepository.findManyByUserId(userId) });
  }
}
