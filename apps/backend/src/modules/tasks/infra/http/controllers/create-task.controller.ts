import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { validationError } from '@/infra/http/validation/common-schemas';
import { CreateTaskUseCase } from '@/modules/tasks/domain/application/usecases/create-task';
import { TaskPresenter } from '@/modules/tasks/infra/http/presenters/task-presenter';
import { taskBodySchema } from '@/modules/tasks/infra/http/validation/task-schemas';

@injectable()
export class CreateTaskController {
  constructor(private createTask: CreateTaskUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = taskBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createTask.execute({ userId: req.user!.sub, ...body.data });
    if (result.isLeft()) {
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(201).json({ task: TaskPresenter.toHTTP(result.value.task) });
  }
}
