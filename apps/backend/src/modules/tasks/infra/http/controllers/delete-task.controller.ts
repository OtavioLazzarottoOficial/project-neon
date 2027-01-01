import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import { DeleteTaskUseCase } from '@/modules/tasks/domain/application/usecases/delete-task';

@injectable()
export class DeleteTaskController {
  constructor(private deleteTask: DeleteTaskUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteTask.execute({ userId: req.user!.sub, taskId: params.data.id });
    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(204).send();
  }
}
