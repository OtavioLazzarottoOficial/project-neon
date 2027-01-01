import { UseCaseError } from '@/core/erros/use-case-error';

/** A conta tem lançamentos, recorrências ou transferências: apagar os deixaria sem conta. */
export class AccountInUseError extends Error implements UseCaseError {
  constructor() {
    super('Account has transactions, recurrences or transfers');
  }
}
