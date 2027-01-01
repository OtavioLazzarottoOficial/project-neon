import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditAccountUseCase } from '@/modules/finance/domain/application/usecases/edit-account';
import { AccountPresenter } from '@/modules/finance/infra/http/presenters/account-presenter';
import {
  accountNameSchema,
  accountTypeSchema,
  balanceSchema,
  categoryColorSchema,
  idParamsSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

const accountBodySchema = z.object({
  name: accountNameSchema,
  type: accountTypeSchema,
  color: categoryColorSchema,
  /** Saldo no dia em que a conta começou a ser usada aqui, em centavos (pode ser negativo). */
  initialBalance: balanceSchema,
});

@injectable()
export class EditAccountController {
  constructor(private editAccount: EditAccountUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const body = accountBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.editAccount.execute({ userId: req.user!.sub, accountId: params.data.id, ...body.data });

    if (result.isLeft()) {
      const error = result.value;
      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      res.status(409).json({ message: error.message, errors: { name: [error.message] } });
      return;
    }

    res.status(200).json({ account: AccountPresenter.toHTTP(result.value.account) });
  }
}
