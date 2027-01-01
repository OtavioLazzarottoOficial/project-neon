import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { SetSpendingLimitUseCase } from '@/modules/finance/domain/application/usecases/set-spending-limit';
import { amountSchema, monthSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

const setSpendingLimitBodySchema = z.object({
  /** "2026-12": só esse mês. Sem ele, vale para todo mês. */
  month: monthSchema.optional(),
  /** Em centavos; null tira o limite. */
  amount: amountSchema.nullable(),
});

@injectable()
export class SetSpendingLimitController {
  constructor(private setSpendingLimit: SetSpendingLimitUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = setSpendingLimitBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.setSpendingLimit.execute({ userId: req.user!.sub, ...body.data });

    res.status(200).json(result.value);
  }
}
