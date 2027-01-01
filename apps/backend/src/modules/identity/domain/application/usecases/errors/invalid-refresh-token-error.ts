import { UseCaseError } from '@/core/erros/use-case-error';

export class InvalidRefreshTokenError extends Error implements UseCaseError {
  constructor() {
    super('Sessão inválida ou expirada. Faça login novamente.');
  }
}
