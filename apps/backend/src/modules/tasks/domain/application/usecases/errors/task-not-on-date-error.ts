import { UseCaseError } from '@/core/erros/use-case-error';

/** A tarefa que repete não aparece no dia informado (outro dia da semana ou antes do início). */
export class TaskNotOnDateError extends Error implements UseCaseError {
  constructor() {
    super('Task does not occur on this date');
  }
}
