import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { parseDay, today } from '@/core/date/day';
import { Either } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import { WorkoutInProgressError } from '@/modules/fitness/domain/application/usecases/errors/workout-in-progress-error';
import {
  AddWorkoutSetUseCase,
  DeleteWorkoutUseCase,
  FetchWorkoutsUseCase,
  FinishWorkoutUseCase,
  GetWorkoutInProgressUseCase,
  GetWorkoutProgressUseCase,
  GetWorkoutUseCase,
  RemoveWorkoutSetUseCase,
  StartWorkoutUseCase,
  UpdateWorkoutSetUseCase,
} from '@/modules/fitness/domain/application/usecases/workouts';
import { Workout } from '@/modules/fitness/domain/enterprise/entities/workout';
import { ExerciseProgressPresenter, WorkoutPresenter } from '@/modules/fitness/infra/http/presenters/fitness-presenters';
import {
  fetchWorkoutsQuerySchema,
  finishWorkoutBodySchema,
  startWorkoutBodySchema,
  workoutExerciseParamsSchema,
  workoutSetBodySchema,
  workoutSetParamsSchema,
} from '@/modules/fitness/infra/http/validation/fitness-schemas';

/** Treinos feitos: começar, marcar as séries, terminar, histórico e evolução da carga. */

type WorkoutResult = Either<ResourceNotFoundError, { workout: Workout }>;

/** Resposta padrão das rotas que devolvem o treino: 404 se não é do usuário. */
function sendWorkout(res: Response, result: WorkoutResult, status = 200) {
  if (result.isLeft()) {
    res.status(404).json({ message: result.value.message });
    return;
  }
  res.status(status).json({ workout: WorkoutPresenter.toHTTP(result.value.workout) });
}

@injectable()
export class StartWorkoutController {
  constructor(private startWorkout: StartWorkoutUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = startWorkoutBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.startWorkout.execute({
      userId: req.user!.sub,
      planId: body.data.planId,
      date: body.data.date ?? today(),
    });

    if (result.isLeft()) {
      const error = result.value;
      if (error instanceof WorkoutInProgressError) {
        // O frontend leva para o treino que já está aberto
        res.status(409).json({ message: error.message, workoutId: error.workoutId });
        return;
      }
      res.status(400).json({ message: error.message, errors: { planId: [error.message] } });
      return;
    }

    res.status(201).json({ workout: WorkoutPresenter.toHTTP(result.value.workout) });
  }
}

@injectable()
export class GetWorkoutInProgressController {
  constructor(private getInProgress: GetWorkoutInProgressUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const { workout } = (await this.getInProgress.execute({ userId: req.user!.sub })).value;
    res.status(200).json({ workout: workout ? WorkoutPresenter.toHTTP(workout) : null });
  }
}

@injectable()
export class FetchWorkoutsController {
  constructor(private fetchWorkouts: FetchWorkoutsUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = fetchWorkoutsQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    let from: Date;
    let to: Date;
    if (query.data.date) {
      from = to = query.data.date;
    } else {
      const month = query.data.month ?? today().toISOString().slice(0, 7);
      from = parseDay(`${month}-01`);
      to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 0));
    }

    const { workouts } = (await this.fetchWorkouts.execute({ userId: req.user!.sub, from, to })).value;
    res.status(200).json({ workouts: workouts.map(WorkoutPresenter.toHTTP) });
  }
}

@injectable()
export class GetWorkoutController {
  constructor(private getWorkout: GetWorkoutUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }
    sendWorkout(res, await this.getWorkout.execute({ userId: req.user!.sub, workoutId: params.data.id }));
  }
}

@injectable()
export class UpdateWorkoutSetController {
  constructor(private updateSet: UpdateWorkoutSetUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = workoutSetParamsSchema.safeParse(req.params);
    const body = workoutSetBodySchema.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json(validationError((params.error ?? body.error)!));
      return;
    }

    sendWorkout(
      res,
      await this.updateSet.execute({
        userId: req.user!.sub,
        workoutId: params.data.id,
        setId: params.data.setId,
        values: body.data,
      }),
    );
  }
}

@injectable()
export class AddWorkoutSetController {
  constructor(private addSet: AddWorkoutSetUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = workoutExerciseParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    sendWorkout(
      res,
      await this.addSet.execute({ userId: req.user!.sub, workoutId: params.data.id, exerciseId: params.data.exerciseId }),
      201,
    );
  }
}

@injectable()
export class RemoveWorkoutSetController {
  constructor(private removeSet: RemoveWorkoutSetUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = workoutSetParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    sendWorkout(res, await this.removeSet.execute({ userId: req.user!.sub, workoutId: params.data.id, setId: params.data.setId }));
  }
}

@injectable()
export class FinishWorkoutController {
  constructor(private finishWorkout: FinishWorkoutUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    const body = finishWorkoutBodySchema.safeParse(req.body ?? {});
    if (!params.success || !body.success) {
      res.status(400).json(validationError((params.error ?? body.error)!));
      return;
    }

    sendWorkout(res, await this.finishWorkout.execute({ userId: req.user!.sub, workoutId: params.data.id, notes: body.data.notes }));
  }
}

@injectable()
export class DeleteWorkoutController {
  constructor(private deleteWorkout: DeleteWorkoutUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteWorkout.execute({ userId: req.user!.sub, workoutId: params.data.id });
    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }
    res.status(204).send();
  }
}

@injectable()
export class GetWorkoutProgressController {
  constructor(private getProgress: GetWorkoutProgressUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const { exercises } = (await this.getProgress.execute({ userId: req.user!.sub })).value;
    res.status(200).json({ exercises: exercises.map(ExerciseProgressPresenter.toHTTP) });
  }
}
