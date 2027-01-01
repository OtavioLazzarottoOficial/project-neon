import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import { FoodAlreadyExistsError } from '@/modules/nutrition/domain/application/usecases/errors/food-already-exists-error';
import { CreateFoodUseCase, DeleteFoodUseCase, EditFoodUseCase, FetchFoodsUseCase } from '@/modules/nutrition/domain/application/usecases/foods';
import { FoodPresenter } from '@/modules/nutrition/infra/http/presenters/nutrition-presenters';
import { foodBodySchema } from '@/modules/nutrition/infra/http/validation/nutrition-schemas';

/** Lista de alimentos do usuário: GET, POST, PUT e DELETE /foods. */

function foodError(res: Response, error: ResourceNotFoundError | FoodAlreadyExistsError) {
  if (error instanceof FoodAlreadyExistsError) {
    res.status(409).json({ message: error.message, errors: { name: [error.message] } });
  } else {
    res.status(404).json({ message: error.message });
  }
}

@injectable()
export class FetchFoodsController {
  constructor(private fetchFoods: FetchFoodsUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const { foods } = (await this.fetchFoods.execute({ userId: req.user!.sub })).value;
    res.status(200).json({ foods: foods.map(FoodPresenter.toHTTP) });
  }
}

@injectable()
export class CreateFoodController {
  constructor(private createFood: CreateFoodUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = foodBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createFood.execute({ userId: req.user!.sub, ...body.data });
    if (result.isLeft()) return foodError(res, result.value);

    res.status(201).json({ food: FoodPresenter.toHTTP(result.value.food) });
  }
}

@injectable()
export class EditFoodController {
  constructor(private editFood: EditFoodUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    const body = foodBodySchema.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json(validationError((params.error ?? body.error)!));
      return;
    }

    const result = await this.editFood.execute({ userId: req.user!.sub, foodId: params.data.id, ...body.data });
    if (result.isLeft()) return foodError(res, result.value);

    res.status(200).json({ food: FoodPresenter.toHTTP(result.value.food) });
  }
}

@injectable()
export class DeleteFoodController {
  constructor(private deleteFood: DeleteFoodUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteFood.execute({ userId: req.user!.sub, foodId: params.data.id });
    if (result.isLeft()) return foodError(res, result.value);

    res.status(204).send();
  }
}
