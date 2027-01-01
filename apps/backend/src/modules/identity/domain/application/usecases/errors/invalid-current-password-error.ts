import { UseCaseError } from '@/core/erros/use-case-error';

export class InvalidCurrentPasswordError extends Error implements UseCaseError {
  constructor() {
    super('A senha atual está incorreta.');
  }
}
