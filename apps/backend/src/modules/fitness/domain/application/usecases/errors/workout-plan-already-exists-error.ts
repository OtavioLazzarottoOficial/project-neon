import { UseCaseError } from '@/core/erros/use-case-error';

/** Já existe uma ficha com esse nome. */
export class WorkoutPlanAlreadyExistsError extends Error implements UseCaseError {
  constructor() {
    super('Workout plan already exists');
  }
}
