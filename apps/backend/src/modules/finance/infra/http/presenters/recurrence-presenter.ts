import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';

export class RecurrencePresenter {
  static toHTTP(recurrence: Recurrence) {
    return {
      id: recurrence.id.toString(),
      categoryId: recurrence.categoryId.toString(),
      accountId: recurrence.accountId.toString(),
      type: recurrence.type,
      description: recurrence.description,
      /** Valor de cada mês, em centavos. */
      amount: recurrence.amount,
      /** Dia do mês (1 a 31). */
      day: recurrence.day,
      /** Data do próximo lançamento: "2027-01-10". */
      nextDate: recurrence.nextDate.toISOString().slice(0, 10),
      createdAt: recurrence.createdAt,
    };
  }
}
