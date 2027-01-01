import { UseCaseError } from '@/core/erros/use-case-error';

/** Um exercício não pode virar cardio (ou deixar de ser): as fichas e os treinos dependem disso. */
export class ExerciseKindChangeError extends Error implements UseCaseError {
  constructor() {
    super('A strength exercise cannot become cardio, nor the other way around');
  }
}
