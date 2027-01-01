import { UseCaseError } from '@/core/erros/use-case-error';

/** Transferência precisa de duas contas diferentes. */
export class SameAccountTransferError extends Error implements UseCaseError {
  constructor() {
    super('Transfer needs two different accounts');
  }
}
