import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { DeleteRecurrenceUseCase } from '@/modules/finance/domain/application/usecases/delete-recurrence';
import { idParamsSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

/** Para a recorrência. Os lançamentos já gerados continuam. */
@injectable()
export class DeleteRecurrenceController {
  constructor(private deleteRecurrence: DeleteRecurrenceUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteRecurrence.execute({ userId: req.user!.sub, recurrenceId: params.data.id });

    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(204).send();
  }
}
