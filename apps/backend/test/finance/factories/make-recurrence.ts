import { faker } from '@faker-js/faker';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Recurrence, RecurrenceProps } from '@/modules/finance/domain/enterprise/entities/recurrence';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export function makeRecurrence(override: Partial<RecurrenceProps> = {}, id?: UniqueEntityID) {
  return Recurrence.create(
    {
      userId: new UniqueEntityID(),
      categoryId: new UniqueEntityID(),
      accountId: new UniqueEntityID(),
      type: TransactionType.EXPENSE,
      description: faker.commerce.productName(),
      amount: faker.number.int({ min: 100, max: 100000 }),
      day: 10,
      nextDate: new Date('2027-01-10T00:00:00.000Z'),
      ...override,
    },
    id,
  );
}
