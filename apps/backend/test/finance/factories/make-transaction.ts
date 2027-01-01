import { faker } from '@faker-js/faker';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Transaction, TransactionProps } from '@/modules/finance/domain/enterprise/entities/transaction';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export function makeTransaction(override: Partial<TransactionProps> = {}, id?: UniqueEntityID) {
  return Transaction.create(
    {
      userId: new UniqueEntityID(),
      categoryId: new UniqueEntityID(),
      accountId: new UniqueEntityID(),
      type: TransactionType.EXPENSE,
      description: faker.commerce.productName(),
      amount: faker.number.int({ min: 100, max: 100000 }),
      date: new Date('2026-12-10T00:00:00.000Z'),
      ...override,
    },
    id,
  );
}
