import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';

export class TransactionPresenter {
  static toHTTP(transaction: Transaction) {
    return {
      id: transaction.id.toString(),
      categoryId: transaction.categoryId.toString(),
      accountId: transaction.accountId.toString(),
      type: transaction.type,
      description: transaction.description,
      /** Em centavos. */
      amount: transaction.amount,
      /** Só o dia: "2026-12-29". */
      date: transaction.date.toISOString().slice(0, 10),
      installment: transaction.installment
        ? {
            groupId: transaction.installment.groupId.toString(),
            number: transaction.installment.number,
            total: transaction.installment.total,
          }
        : null,
      /** Recorrência que gerou o lançamento, se houver. */
      recurrenceId: transaction.recurrenceId?.toString() ?? null,
      createdAt: transaction.createdAt,
    };
  }
}
