import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { CreateTransferUseCase } from '@/modules/finance/domain/application/usecases/create-transfer';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { TransferPresenter } from '@/modules/finance/infra/http/presenters/transfer-presenter';
import { amountSchema, dateSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

const createTransferBodySchema = z.object({
  fromAccountId: z.uuid(),
  toAccountId: z.uuid(),
  /** Em centavos. */
  amount: amountSchema,
  date: dateSchema,
  description: z.string().trim().max(200).default(''),
});

@injectable()
export class CreateTransferController {
  constructor(private createTransfer: CreateTransferUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = createTransferBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createTransfer.execute({ userId: req.user!.sub, ...body.data });

    if (result.isLeft()) {
      const error = result.value;
      // Conta inexistente ou de outro usuário: aponta as duas; mesma conta: aponta o destino
      const errors =
        error instanceof InvalidAccountError
          ? { fromAccountId: [error.message], toAccountId: [error.message] }
          : { toAccountId: [error.message] };
      res.status(400).json({ message: error.message, errors });
      return;
    }

    res.status(201).json({ transfer: TransferPresenter.toHTTP(result.value.transfer) });
  }
}
