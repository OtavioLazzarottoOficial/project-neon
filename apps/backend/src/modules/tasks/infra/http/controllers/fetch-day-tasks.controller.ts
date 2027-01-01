import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { toDayString, today } from '@/core/date/day';
import { dateSchema, validationError } from '@/infra/http/validation/common-schemas';
import { FetchDayTasksUseCase } from '@/modules/tasks/domain/application/usecases/fetch-day-tasks';
import { TaskPresenter } from '@/modules/tasks/infra/http/presenters/task-presenter';

// Sem `date`, hoje (dia em UTC). O frontend manda o dia local.
const fetchDayTasksQuerySchema = z.object({ date: dateSchema.optional() });

@injectable()
export class FetchDayTasksController {
  constructor(private fetchDayTasks: FetchDayTasksUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = fetchDayTasksQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    const day = query.data.date ?? today();
    const result = await this.fetchDayTasks.execute({ userId: req.user!.sub, day });
    const { tasks, overdue } = result.value;

    res.status(200).json({
      date: toDayString(day),
      tasks: tasks.map(({ task, done }) => TaskPresenter.toHTTP(task, done)),
      overdue: overdue.map((task) => TaskPresenter.toHTTP(task)),
    });
  }
}
