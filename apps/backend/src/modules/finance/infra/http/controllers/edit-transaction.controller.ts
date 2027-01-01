import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditTransactionUseCase } from '@/modules/finance/domain/application/usecases/edit-transaction';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { TransactionPresenter } from '@/modules/finance/infra/http/presenters/transaction-presenter';
import {
  amountSchema,
  dateSchema,
  idParamsSchema,
  transactionTypeSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

const editTransactionBodySchema = z.object({
  type: transactionTypeSchema,
  categoryId: z.uuid(),
  accountId: z.uuid(),
  description: z.string().trim().min(1).max(200),
  amount: amountSchema,
  date: dateSchema,
});

@injectable()
export class EditTransactionController {
  constructor(private editTransaction: EditTransactionUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const body = editTransactionBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.editTransaction.execute({
      userId: req.user!.sub,
      transactionId: params.data.id,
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

    res.status(200).json({ transaction: TransactionPresenter.toHTTP(result.value.transaction) });
  }
}
