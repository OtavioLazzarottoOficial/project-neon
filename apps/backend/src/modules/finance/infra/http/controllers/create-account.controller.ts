import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { CreateAccountUseCase } from '@/modules/finance/domain/application/usecases/create-account';
import { AccountPresenter } from '@/modules/finance/infra/http/presenters/account-presenter';
import {
  accountNameSchema,
  accountTypeSchema,
  balanceSchema,
  categoryColorSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

const accountBodySchema = z.object({
  name: accountNameSchema,
  type: accountTypeSchema,
  color: categoryColorSchema,
  /** Saldo no dia em que a conta começou a ser usada aqui, em centavos (pode ser negativo). */
  initialBalance: balanceSchema.default(0),
});

@injectable()
export class CreateAccountController {
  constructor(private createAccount: CreateAccountUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = accountBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createAccount.execute({ userId: req.user!.sub, ...body.data });

    if (result.isLeft()) {
      // Nome repetido
      res.status(409).json({ message: result.value.message, errors: { name: [result.value.message] } });
      return;
    }

    res.status(201).json({ account: AccountPresenter.toHTTP(result.value.account) });
  }
}
