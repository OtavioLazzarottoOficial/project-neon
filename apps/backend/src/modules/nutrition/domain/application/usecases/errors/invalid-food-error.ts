import { UseCaseError } from '@/core/erros/use-case-error';

/** O alimento do registro não existe ou é de outro usuário. */
export class InvalidFoodError extends Error implements UseCaseError {
  constructor() {
    super('Food not found');
  }
}
