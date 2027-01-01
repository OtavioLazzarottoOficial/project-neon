import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { GenerateDueRecurrencesUseCase } from '@/modules/finance/domain/application/usecases/generate-due-recurrences';
import { GetDashboardUseCase } from '@/modules/finance/domain/application/usecases/get-dashboard';
import { today } from '@/modules/finance/domain/application/utils/calendar';
import { monthSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

const getDashboardQuerySchema = z.object({ month: monthSchema });

@injectable()
export class GetDashboardController {
  constructor(
    private getDashboard: GetDashboardUseCase,
    private generateDueRecurrences: GenerateDueRecurrencesUseCase,
  ) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = getDashboardQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    // Recorrências que chegaram viram lançamentos antes de mostrar o mês
    await this.generateDueRecurrences.execute({ userId: req.user!.sub, today: today() });

    const result = await this.getDashboard.execute({ userId: req.user!.sub, month: query.data.month });

    res.status(200).json(result.value);
  }
}
