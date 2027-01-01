import { UseCaseError } from '@/core/erros/use-case-error';

/** Já existe um exercício com esse nome na lista do usuário. */
export class ExerciseAlreadyExistsError extends Error implements UseCaseError {
  constructor() {
    super('Exercise already exists');
  }
}
