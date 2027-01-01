import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { GenerateDueRecurrencesUseCase } from '@/modules/finance/domain/application/usecases/generate-due-recurrences';
import { FetchTransactionsUseCase } from '@/modules/finance/domain/application/usecases/fetch-transactions';
import { TransactionPresenter } from '@/modules/finance/infra/http/presenters/transaction-presenter';
import { today } from '@/modules/finance/domain/application/utils/calendar';
import { monthSchema, transactionTypeSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

const fetchTransactionsQuerySchema = z.object({
  month: monthSchema,
  type: transactionTypeSchema.optional(),
  categoryId: z.uuid().optional(),
  accountId: z.uuid().optional(),
});

@injectable()
export class FetchTransactionsController {
  constructor(
    private fetchTransactions: FetchTransactionsUseCase,
    private generateDueRecurrences: GenerateDueRecurrencesUseCase,
  ) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = fetchTransactionsQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    // Recorrências que chegaram viram lançamentos antes de mostrar o mês
    await this.generateDueRecurrences.execute({ userId: req.user!.sub, today: today() });

    const result = await this.fetchTransactions.execute({ userId: req.user!.sub, ...query.data });

    if (result.isLeft()) {
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(200).json({
      transactions: result.value.transactions.map(TransactionPresenter.toHTTP),
      summary: result.value.summary,
    });
  }
}
