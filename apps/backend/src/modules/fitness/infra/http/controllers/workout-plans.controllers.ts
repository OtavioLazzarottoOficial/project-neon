import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import { InvalidExerciseError } from '@/modules/fitness/domain/application/usecases/errors/invalid-exercise-error';
import { WorkoutPlanAlreadyExistsError } from '@/modules/fitness/domain/application/usecases/errors/workout-plan-already-exists-error';
import {
  CreateWorkoutPlanUseCase,
  DeleteWorkoutPlanUseCase,
  EditWorkoutPlanUseCase,
  FetchWorkoutPlansUseCase,
} from '@/modules/fitness/domain/application/usecases/workout-plans';
import { WorkoutPlanPresenter } from '@/modules/fitness/infra/http/presenters/fitness-presenters';
import { workoutPlanBodySchema } from '@/modules/fitness/infra/http/validation/fitness-schemas';

/** Fichas de treino: GET, POST, PUT e DELETE /workout-plans. */

function planError(res: Response, error: WorkoutPlanAlreadyExistsError | InvalidExerciseError) {
  if (error instanceof InvalidExerciseError) {
    // Exercício de outro usuário ou de outro tipo: como nas contas das finanças, 400
    res.status(400).json({ message: error.message, errors: { exercises: [error.message] } });
    return;
  }
  res.status(409).json({ message: error.message, errors: { name: [error.message] } });
}

@injectable()
export class FetchWorkoutPlansController {
  constructor(private fetchPlans: FetchWorkoutPlansUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const result = await this.fetchPlans.execute({ userId: req.user!.sub });
    res.status(200).json({ plans: result.value.plans.map(WorkoutPlanPresenter.toHTTP) });
  }
}

@injectable()
export class CreateWorkoutPlanController {
  constructor(private createPlan: CreateWorkoutPlanUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = workoutPlanBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createPlan.execute({ userId: req.user!.sub, ...body.data });
    if (result.isLeft()) return planError(res, result.value);

    res.status(201).json({ plan: WorkoutPlanPresenter.toHTTP(result.value.plan) });
  }
}

@injectable()
export class EditWorkoutPlanController {
  constructor(private editPlan: EditWorkoutPlanUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    const body = workoutPlanBodySchema.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json(validationError((params.error ?? body.error)!));
      return;
    }

    const result = await this.editPlan.execute({ userId: req.user!.sub, planId: params.data.id, ...body.data });
    if (result.isLeft()) {
      const error = result.value;
      if (!(error instanceof ResourceNotFoundError)) return planError(res, error);
      res.status(404).json({ message: error.message });
      return;
    }

    res.status(200).json({ plan: WorkoutPlanPresenter.toHTTP(result.value.plan) });
  }
}

@injectable()
export class DeleteWorkoutPlanController {
  constructor(private deletePlan: DeleteWorkoutPlanUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deletePlan.execute({ userId: req.user!.sub, planId: params.data.id });
    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(204).send();
  }
}
