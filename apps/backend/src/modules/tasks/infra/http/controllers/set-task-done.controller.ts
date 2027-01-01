import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { dateSchema, idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import { SetTaskDoneUseCase } from '@/modules/tasks/domain/application/usecases/set-task-done';
import { TaskPresenter } from '@/modules/tasks/infra/http/presenters/task-presenter';

// `date` é obrigatório para a tarefa que repete (marca só aquele dia)
const setTaskDoneBodySchema = z.object({
  done: z.boolean(),
  date: dateSchema.optional(),
});

@injectable()
export class SetTaskDoneController {
  constructor(private setTaskDone: SetTaskDoneUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const body = setTaskDoneBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.setTaskDone.execute({ userId: req.user!.sub, taskId: params.data.id, ...body.data });
    if (result.isLeft()) {
      const error = result.value;
      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      res.status(400).json({ message: error.message, errors: { date: [error.message] } });
      return;
    }

    res.status(200).json({ task: TaskPresenter.toHTTP(result.value.task, result.value.done) });
  }
}
