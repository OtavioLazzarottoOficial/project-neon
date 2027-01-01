import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteAccountUseCase } from '@/modules/finance/domain/application/usecases/delete-account';
import { idParamsSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

@injectable()
export class DeleteAccountController {
  constructor(private deleteAccount: DeleteAccountUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteAccount.execute({ userId: req.user!.sub, accountId: params.data.id });

    if (result.isLeft()) {
      const error = result.value;
      // Com lançamentos, recorrências ou transferências: 409
      res.status(error instanceof ResourceNotFoundError ? 404 : 409).json({ message: error.message });
      return;
    }

    res.status(204).send();
  }
}
