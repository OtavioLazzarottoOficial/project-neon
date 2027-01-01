import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditRecurrenceUseCase } from '@/modules/finance/domain/application/usecases/edit-recurrence';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { RecurrencePresenter } from '@/modules/finance/infra/http/presenters/recurrence-presenter';
import {
  amountSchema,
  dayOfMonthSchema,
  descriptionSchema,
  idParamsSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

// O tipo não muda. Vale para os próximos lançamentos; os já gerados ficam como estão.
const editRecurrenceBodySchema = z.object({
  categoryId: z.uuid(),
  accountId: z.uuid(),
  description: descriptionSchema,
  amount: amountSchema,
  day: dayOfMonthSchema,
});

@injectable()
export class EditRecurrenceController {
  constructor(private editRecurrence: EditRecurrenceUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const body = editRecurrenceBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.editRecurrence.execute({
      userId: req.user!.sub,
      recurrenceId: params.data.id,
      ...body.data,
    });

    if (result.isLeft()) {
      const error = result.value;
      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      if (error instanceof InvalidAccountError) {
        res.status(400).json({ message: error.message, errors: { accountId: [error.message] } });
        return;
      }
      if (error instanceof InvalidCategoryError) {
        res.status(400).json({ message: error.message, errors: { categoryId: [error.message] } });
        return;
      }
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(200).json({ recurrence: RecurrencePresenter.toHTTP(result.value.recurrence) });
  }
}
