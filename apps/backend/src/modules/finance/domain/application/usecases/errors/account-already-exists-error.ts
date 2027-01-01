import { UseCaseError } from '@/core/erros/use-case-error';

/** Já existe uma conta do usuário com esse nome. */
export class AccountAlreadyExistsError extends Error implements UseCaseError {
  constructor(name: string) {
    super(`Account "${name}" already exists`);
  }
}
