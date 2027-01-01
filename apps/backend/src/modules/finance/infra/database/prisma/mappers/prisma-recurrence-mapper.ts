import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { Prisma, Recurrence as PrismaRecurrence } from '@/generated/prisma/client';

export class PrismaRecurrenceMapper {
  static toDomain(raw: PrismaRecurrence) {
    return Recurrence.create(
      {
        userId: new UniqueEntityID(raw.userId),
        categoryId: new UniqueEntityID(raw.categoryId),
        accountId: new UniqueEntityID(raw.accountId),
        type: raw.type === 'INCOME' ? TransactionType.INCOME : TransactionType.EXPENSE,
        description: raw.description,
        amount: raw.amount,
        day: raw.day,
        nextDate: raw.nextDate,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(recurrence: Recurrence): Prisma.RecurrenceUncheckedCreateInput {
    return {
      id: recurrence.id.toString(),
      userId: recurrence.userId.toString(),
      categoryId: recurrence.categoryId.toString(),
      accountId: recurrence.accountId.toString(),
      type: recurrence.type,
      description: recurrence.description,
      amount: recurrence.amount,
      day: recurrence.day,
      nextDate: recurrence.nextDate,
      createdAt: recurrence.createdAt,
      updatedAt: recurrence.updatedAt,
    };
  }
}
