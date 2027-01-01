import { UseCaseError } from '@/core/erros/use-case-error';

/** Já há um treino em andamento: termine (ou apague) antes de começar outro. */
export class WorkoutInProgressError extends Error implements UseCaseError {
  constructor(public readonly workoutId: string) {
    super('There is a workout in progress');
  }
}
