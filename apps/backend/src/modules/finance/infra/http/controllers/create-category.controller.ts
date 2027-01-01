import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { CreateCategoryUseCase } from '@/modules/finance/domain/application/usecases/create-category';
import { BudgetNotAllowedError } from '@/modules/finance/domain/application/usecases/errors/budget-not-allowed-error';
import { CategoryPresenter } from '@/modules/finance/infra/http/presenters/category-presenter';
import {
  amountSchema,
  categoryColorSchema,
  categoryNameSchema,
  transactionTypeSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

const createCategoryBodySchema = z.object({
  name: categoryNameSchema,
  type: transactionTypeSchema,
  color: categoryColorSchema,
  /** Limite por mês em centavos; null ou ausente = sem limite. */
  monthlyBudget: amountSchema.nullable().optional(),
});

@injectable()
export class CreateCategoryController {
  constructor(private createCategory: CreateCategoryUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = createCategoryBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createCategory.execute({ userId: req.user!.sub, ...body.data });

    if (result.value instanceof BudgetNotAllowedError) {
      res.status(400).json({ message: result.value.message, errors: { monthlyBudget: [result.value.message] } });
      return;
    }

    if (result.isLeft()) {
      // Já existe uma categoria com esse nome e tipo
      res.status(409).json({ message: result.value.message });
      return;
    }

    res.status(201).json({ category: CategoryPresenter.toHTTP(result.value.category) });
  }
}
