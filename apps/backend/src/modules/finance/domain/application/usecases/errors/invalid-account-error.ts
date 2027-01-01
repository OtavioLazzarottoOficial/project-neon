import { UseCaseError } from '@/core/erros/use-case-error';

/** A conta não existe ou não é do usuário. */
export class InvalidAccountError extends Error implements UseCaseError {
  constructor() {
    super('Invalid account');
  }
}
