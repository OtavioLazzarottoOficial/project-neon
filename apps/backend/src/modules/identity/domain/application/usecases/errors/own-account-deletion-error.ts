import { UseCaseError } from '@/core/erros/use-case-error';

export class OwnAccountDeletionError extends Error implements UseCaseError {
  constructor() {
    super('Você não pode excluir a sua própria conta.');
  }
}
