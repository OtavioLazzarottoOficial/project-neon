import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';

export abstract class RecurrencesRepository {
  abstract findById(id: string): Promise<Recurrence | null>;
  /** Recorrências do usuário: despesas antes, depois por dia do mês. */
  abstract findManyByUserId(userId: string): Promise<Recurrence[]>;
  /** Recorrências do usuário com lançamento a gerar (próxima data até `today`). */
  abstract findDueByUserId(userId: string, today: Date): Promise<Recurrence[]>;
  abstract countByCategoryId(categoryId: string): Promise<number>;
  abstract countByAccountId(accountId: string): Promise<number>;
  abstract create(recurrence: Recurrence): Promise<void>;
  abstract save(recurrence: Recurrence): Promise<void>;
  /** Para a recorrência. Os lançamentos já gerados continuam, sem o vínculo. */
  abstract delete(recurrence: Recurrence): Promise<void>;
}
