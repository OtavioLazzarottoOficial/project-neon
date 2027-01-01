import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import { ExerciseAlreadyExistsError } from '@/modules/fitness/domain/application/usecases/errors/exercise-already-exists-error';
import { ExerciseKindChangeError } from '@/modules/fitness/domain/application/usecases/errors/exercise-kind-change-error';
import {
  CreateExerciseUseCase,
  DeleteExerciseUseCase,
  EditExerciseUseCase,
  FetchExercisesUseCase,
} from '@/modules/fitness/domain/application/usecases/exercises';
import { ExercisePresenter } from '@/modules/fitness/infra/http/presenters/fitness-presenters';
import { exerciseBodySchema } from '@/modules/fitness/infra/http/validation/fitness-schemas';

/** Lista de exercícios do usuário: GET, POST, PUT e DELETE /exercises. */

function exerciseError(res: Response, error: ResourceNotFoundError | ExerciseAlreadyExistsError | ExerciseKindChangeError) {
  if (error instanceof ExerciseAlreadyExistsError) {
    res.status(409).json({ message: error.message, errors: { name: [error.message] } });
  } else if (error instanceof ExerciseKindChangeError) {
    res.status(400).json({ message: error.message, errors: { muscleGroup: [error.message] } });
  } else {
    res.status(404).json({ message: error.message });
  }
}

@injectable()
export class FetchExercisesController {
  constructor(private fetchExercises: FetchExercisesUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const { exercises } = (await this.fetchExercises.execute({ userId: req.user!.sub })).value;
    res.status(200).json({ exercises: exercises.map(ExercisePresenter.toHTTP) });
  }
}

@injectable()
export class CreateExerciseController {
  constructor(private createExercise: CreateExerciseUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = exerciseBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.createExercise.execute({ userId: req.user!.sub, ...body.data });
    if (result.isLeft()) return exerciseError(res, result.value);

    res.status(201).json({ exercise: ExercisePresenter.toHTTP(result.value.exercise) });
  }
}

@injectable()
export class EditExerciseController {
  constructor(private editExercise: EditExerciseUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    const body = exerciseBodySchema.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json(validationError((params.error ?? body.error)!));
      return;
    }

    const result = await this.editExercise.execute({ userId: req.user!.sub, exerciseId: params.data.id, ...body.data });
    if (result.isLeft()) return exerciseError(res, result.value);

    res.status(200).json({ exercise: ExercisePresenter.toHTTP(result.value.exercise) });
  }
}

@injectable()
export class DeleteExerciseController {
  constructor(private deleteExercise: DeleteExerciseUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteExercise.execute({ userId: req.user!.sub, exerciseId: params.data.id });
    if (result.isLeft()) return exerciseError(res, result.value);

    res.status(204).send();
  }
}
