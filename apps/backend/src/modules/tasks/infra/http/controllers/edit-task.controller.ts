import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import { EditTaskUseCase } from '@/modules/tasks/domain/application/usecases/edit-task';
import { TaskPresenter } from '@/modules/tasks/infra/http/presenters/task-presenter';
import { taskBodySchema } from '@/modules/tasks/infra/http/validation/task-schemas';

@injectable()
export class EditTaskController {
  constructor(private editTask: EditTaskUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const body = taskBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.editTask.execute({ userId: req.user!.sub, taskId: params.data.id, ...body.data });
    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(200).json({ task: TaskPresenter.toHTTP(result.value.task) });
  }
}
