import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteTransactionUseCase } from '@/modules/finance/domain/application/usecases/delete-transaction';
import { idParamsSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

// ?scope=all apaga todas as parcelas da mesma compra
const deleteTransactionQuerySchema = z.object({
  scope: z.enum(['single', 'all']).default('single'),
});

@injectable()
export class DeleteTransactionController {
  constructor(private deleteTransaction: DeleteTransactionUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const query = deleteTransactionQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    const result = await this.deleteTransaction.execute({
      userId: req.user!.sub,
      transactionId: params.data.id,
      scope: query.data.scope,
    });

    if (result.isLeft()) {
      const error = result.value;
      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(204).send();
  }
}
