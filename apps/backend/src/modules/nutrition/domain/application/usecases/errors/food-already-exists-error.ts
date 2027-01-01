import { UseCaseError } from '@/core/erros/use-case-error';

/** Já existe um alimento com esse nome na lista do usuário. */
export class FoodAlreadyExistsError extends Error implements UseCaseError {
  constructor() {
    super('Food already exists');
  }
}
