import { UseCaseError } from '@/core/erros/use-case-error';

/** A categoria não existe, não é do usuário ou é de outro tipo (despesa x receita). */
export class InvalidCategoryError extends Error implements UseCaseError {
  constructor() {
    super('Invalid category');
  }
}
