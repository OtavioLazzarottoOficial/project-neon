import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { CreateRecurrenceUseCase } from '@/modules/finance/domain/application/usecases/create-recurrence';
import { addMonths, today } from '@/modules/finance/domain/application/utils/calendar';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { RecurrencePresenter } from '@/modules/finance/infra/http/presenters/recurrence-presenter';
import { TransactionPresenter } from '@/modules/finance/infra/http/presenters/transaction-presenter';
import {
  amountSchema,
  dateSchema,
  descriptionSchema,
  transactionTypeSchema,
  validationError,
} from '@/modules/finance/infra/http/validation/finance-schemas';

/** Até quantos meses para trás a recorrência pode começar (cada mês vira um lançamento na hora). */
const MAX_MONTHS_BACK = 12;

const createRecurrenceBodySchema = z.object({
  type: transactionTypeSchema,
  categoryId: z.uuid(),
  accountId: z.uuid(),
  description: descriptionSchema,
  /** Valor de cada mês, em centavos. */
  amount: amountSchema,
  /** Primeiro lançamento; o dia dele vira o dia de todo mês. */
  startDate: dateSchema.refine(
    (date) => date >= addMonths(today(), -MAX_MONTHS_BACK),
    `A recorrência pode começar no máximo ${MAX_MONTHS_BACK} meses atrás`,
  ),
});

@injectable()
export class CreateRecurrenceController {
  constructor(private createRecurrence: CreateRecurrenceUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = createRecurrenceBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createRecurrence.execute({ userId: req.user!.sub, ...body.data, today: today() });

    if (result.isLeft()) {
      // Conta ou categoria inexistente, de outro usuário (ou categoria de outro tipo)
      const field = result.value instanceof InvalidAccountError ? 'accountId' : 'categoryId';
      res.status(400).json({ message: result.value.message, errors: { [field]: [result.value.message] } });
      return;
    }

    res.status(201).json({
      recurrence: RecurrencePresenter.toHTTP(result.value.recurrence),
      /** Lançamentos já gerados (os meses do início até hoje). */
      transactions: result.value.transactions.map(TransactionPresenter.toHTTP),
    });
  }
}
