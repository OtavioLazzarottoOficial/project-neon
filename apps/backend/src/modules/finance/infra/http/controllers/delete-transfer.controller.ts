import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { DeleteTransferUseCase } from '@/modules/finance/domain/application/usecases/delete-transfer';
import { idParamsSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

@injectable()
export class DeleteTransferController {
  constructor(private deleteTransfer: DeleteTransferUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteTransfer.execute({ userId: req.user!.sub, transferId: params.data.id });

    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(204).send();
  }
}
