import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Transfer, TransferProps } from '@/modules/finance/domain/enterprise/entities/transfer';

export function makeTransfer(override: Partial<TransferProps> = {}, id?: UniqueEntityID) {
  return Transfer.create(
    {
      userId: new UniqueEntityID(),
      fromAccountId: new UniqueEntityID(),
      toAccountId: new UniqueEntityID(),
      amount: 10000,
      date: new Date('2026-12-10T00:00:00.000Z'),
      ...override,
    },
    id,
  );
}
