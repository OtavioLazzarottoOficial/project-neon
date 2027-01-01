import { UseCaseError } from '@/core/erros/use-case-error';

/** Limite mensal só existe em categorias de despesa. */
export class BudgetNotAllowedError extends Error implements UseCaseError {
  constructor() {
    super('Only expense categories can have a monthly budget');
  }
}
