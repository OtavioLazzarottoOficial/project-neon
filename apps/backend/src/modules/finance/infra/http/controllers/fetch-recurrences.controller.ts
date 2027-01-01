import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { FetchRecurrencesUseCase } from '@/modules/finance/domain/application/usecases/fetch-recurrences';
import { GenerateDueRecurrencesUseCase } from '@/modules/finance/domain/application/usecases/generate-due-recurrences';
import { today } from '@/modules/finance/domain/application/utils/calendar';
import { RecurrencePresenter } from '@/modules/finance/infra/http/presenters/recurrence-presenter';

@injectable()
export class FetchRecurrencesController {
  constructor(
    private fetchRecurrences: FetchRecurrencesUseCase,
    private generateDueRecurrences: GenerateDueRecurrencesUseCase,
  ) {}

  async handle(req: Request, res: Response): Promise<void> {
    // Gera o que já chegou: assim o "próximo" de cada recorrência nunca fica no passado
    await this.generateDueRecurrences.execute({ userId: req.user!.sub, today: today() });

    const result = await this.fetchRecurrences.execute({ userId: req.user!.sub });
    res.status(200).json({ recurrences: result.value.recurrences.map(RecurrencePresenter.toHTTP) });
  }
}
