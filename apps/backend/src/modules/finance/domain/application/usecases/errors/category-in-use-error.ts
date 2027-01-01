import { UseCaseError } from '@/core/erros/use-case-error';

/** A categoria tem lançamentos ou recorrências: apagar os deixaria sem categoria. */
export class CategoryInUseError extends Error implements UseCaseError {
  constructor() {
    super('Category has transactions');
  }
}
