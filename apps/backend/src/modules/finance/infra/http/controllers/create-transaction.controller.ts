import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { CreateTransactionUseCase } from '@/modules/finance/domain/application/usecases/create-transaction';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { TransactionPresenter } from '@/modules/finance/infra/http/presenters/transaction-presenter';
import {
  amountSchema,
  dateSchema,
  transactionTypeSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

const createTransactionBodySchema = z.object({
  type: transactionTypeSchema,
  categoryId: z.uuid(),
  accountId: z.uuid(),
  description: z.string().trim().min(1).max(200),
  /** Valor total em centavos (parcelado, é dividido entre as parcelas). */
  amount: amountSchema,
  date: dateSchema,
  /** 1 = à vista; até 60 parcelas mensais. */
  installments: z.number().int().min(1).max(60).default(1),
});

@injectable()
export class CreateTransactionController {
  constructor(private createTransaction: CreateTransactionUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = createTransactionBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    if (body.data.amount < body.data.installments) {
      res.status(400).json({
        message: 'Validation failed',
        errors: { amount: ['O valor precisa dar pelo menos 1 centavo por parcela'] },
      });
      return;
    }

    const result = await this.createTransaction.execute({ userId: req.user!.sub, ...body.data });

    if (result.isLeft()) {
      // Conta ou categoria inexistente, de outro usuário (ou categoria de outro tipo)
      const field = result.value instanceof InvalidAccountError ? 'accountId' : 'categoryId';
      res.status(400).json({ message: result.value.message, errors: { [field]: [result.value.message] } });
      return;
    }

    res.status(201).json({ transactions: result.value.transactions.map(TransactionPresenter.toHTTP) });
  }
}
