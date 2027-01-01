import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { FoodsRepository } from '@/modules/nutrition/domain/application/repositories/foods-repository';
import { FoodAlreadyExistsError } from '@/modules/nutrition/domain/application/usecases/errors/food-already-exists-error';
import { DEFAULT_FOODS } from '@/modules/nutrition/domain/application/utils/default-foods';
import { Food, FoodData } from '@/modules/nutrition/domain/enterprise/entities/food';

/** Lista de alimentos do usuário; no primeiro acesso, cria a lista inicial (TACO). */
@injectable()
export class FetchFoodsUseCase {
  constructor(private foodsRepository: FoodsRepository) {}

  async execute({ userId }: { userId: string }): Promise<Either<never, { foods: Food[] }>> {
    const foods = await this.foodsRepository.findManyByUserId(userId);
    if (foods.length > 0) return right({ foods });

    const owner = new UniqueEntityID(userId);
    await this.foodsRepository.createMany(DEFAULT_FOODS.map((item) => Food.create({ userId: owner, ...item })));
    return right({ foods: await this.foodsRepository.findManyByUserId(userId) });
  }
}

@injectable()
export class CreateFoodUseCase {
  constructor(private foodsRepository: FoodsRepository) {}

  async execute({ userId, ...data }: FoodData & { userId: string }): Promise<Either<FoodAlreadyExistsError, { food: Food }>> {
    if (await this.foodsRepository.findByName(userId, data.name)) return left(new FoodAlreadyExistsError());

    const food = Food.create({ userId: new UniqueEntityID(userId), ...data });
    await this.foodsRepository.create(food);
    return right({ food });
  }
}

/** Editar não muda o que já foi registrado nas refeições (elas guardam os valores da época). */
@injectable()
export class EditFoodUseCase {
  constructor(private foodsRepository: FoodsRepository) {}

  async execute({
    userId,
    foodId,
    ...data
  }: FoodData & { userId: string; foodId: string }): Promise<Either<ResourceNotFoundError | FoodAlreadyExistsError, { food: Food }>> {
    const food = await this.foodsRepository.findById(foodId);
    if (!food || !food.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    const sameName = await this.foodsRepository.findByName(userId, data.name);
    if (sameName && !sameName.id.equals(food.id)) return left(new FoodAlreadyExistsError());

    food.update(data);
    await this.foodsRepository.save(food);
    return right({ food });
  }
}

@injectable()
export class DeleteFoodUseCase {
  constructor(private foodsRepository: FoodsRepository) {}

  async execute({ userId, foodId }: { userId: string; foodId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const food = await this.foodsRepository.findById(foodId);
    if (!food || !food.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    await this.foodsRepository.delete(food);
    return right(null);
  }
}
