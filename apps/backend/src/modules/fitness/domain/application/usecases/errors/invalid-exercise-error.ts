import { UseCaseError } from '@/core/erros/use-case-error';

/** A ficha usa um exercício que não está na lista do usuário (ou o tipo não bate com o dele). */
export class InvalidExerciseError extends Error implements UseCaseError {
  constructor() {
    super('Exercise not found in your list');
  }
}
