import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditCategoryUseCase } from '@/modules/finance/domain/application/usecases/edit-category';
import { BudgetNotAllowedError } from '@/modules/finance/domain/application/usecases/errors/budget-not-allowed-error';
import { CategoryAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/category-already-exists-error';
import { CategoryPresenter } from '@/modules/finance/infra/http/presenters/category-presenter';
import {
  amountSchema,
  categoryColorSchema,
  categoryNameSchema,
  idParamsSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

// O tipo (despesa/receita) não muda: os lançamentos da categoria dependem dele
const editCategoryBodySchema = z.object({
  name: categoryNameSchema,
  color: categoryColorSchema,
  /** Limite por mês em centavos; null tira o limite e ausente mantém o atual. */
  monthlyBudget: amountSchema.nullable().optional(),
});

@injectable()
export class EditCategoryController {
  constructor(private editCategory: EditCategoryUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const body = editCategoryBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.editCategory.execute({
      userId: req.user!.sub,
      categoryId: params.data.id,
      ...body.data,
    });

    if (result.isLeft()) {
      const error = result.value;
      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      if (error instanceof CategoryAlreadyExistsError) {
        res.status(409).json({ message: error.message });
        return;
      }
      if (error instanceof BudgetNotAllowedError) {
        res.status(400).json({ message: error.message, errors: { monthlyBudget: [error.message] } });
        return;
      }
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(200).json({ category: CategoryPresenter.toHTTP(result.value.category) });
  }
}
