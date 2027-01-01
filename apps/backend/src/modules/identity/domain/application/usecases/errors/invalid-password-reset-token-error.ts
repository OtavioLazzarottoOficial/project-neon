import { UseCaseError } from '@/core/erros/use-case-error';

export class InvalidPasswordResetTokenError extends Error implements UseCaseError {
  constructor() {
    super('O link de recuperação de senha é inválido ou expirou.');
  }
}
