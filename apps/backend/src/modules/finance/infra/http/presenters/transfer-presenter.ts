import { Transfer } from '@/modules/finance/domain/enterprise/entities/transfer';

export class TransferPresenter {
  static toHTTP(transfer: Transfer) {
    return {
      id: transfer.id.toString(),
      fromAccountId: transfer.fromAccountId.toString(),
      toAccountId: transfer.toAccountId.toString(),
      /** Em centavos. */
      amount: transfer.amount,
      /** Só o dia: "2026-12-29". */
      date: transfer.date.toISOString().slice(0, 10),
      description: transfer.description,
      createdAt: transfer.createdAt,
    };
  }
}
