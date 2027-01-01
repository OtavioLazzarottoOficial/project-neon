import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { FetchTransfersUseCase } from '@/modules/finance/domain/application/usecases/fetch-transfers';
import { TransferPresenter } from '@/modules/finance/infra/http/presenters/transfer-presenter';
import { monthSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

const fetchTransfersQuerySchema = z.object({ month: monthSchema });

@injectable()
export class FetchTransfersController {
  constructor(private fetchTransfers: FetchTransfersUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = fetchTransfersQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    const result = await this.fetchTransfers.execute({ userId: req.user!.sub, month: query.data.month });

    res.status(200).json({ transfers: result.value.transfers.map(TransferPresenter.toHTTP) });
  }
}
