import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { Prisma, Transaction as PrismaTransaction } from '@/generated/prisma/client';

export class PrismaTransactionMapper {
  static toDomain(raw: PrismaTransaction) {
    const hasInstallment = raw.installmentGroupId && raw.installmentNumber && raw.installmentTotal;

    return Transaction.create(
      {
        userId: new UniqueEntityID(raw.userId),
        categoryId: new UniqueEntityID(raw.categoryId),
        accountId: new UniqueEntityID(raw.accountId),
        type: raw.type === 'INCOME' ? TransactionType.INCOME : TransactionType.EXPENSE,
        description: raw.description,
        amount: raw.amount,
        date: raw.date,
        installment: hasInstallment
          ? {
              groupId: new UniqueEntityID(raw.installmentGroupId!),
              number: raw.installmentNumber!,
              total: raw.installmentTotal!,
            }
          : null,
        recurrenceId: raw.recurrenceId ? new UniqueEntityID(raw.recurrenceId) : null,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(transaction: Transaction): Prisma.TransactionUncheckedCreateInput {
    return {
      id: transaction.id.toString(),
      userId: transaction.userId.toString(),
      categoryId: transaction.categoryId.toString(),
      accountId: transaction.accountId.toString(),
      type: transaction.type,
      description: transaction.description,
      amount: transaction.amount,
      date: transaction.date,
      installmentGroupId: transaction.installment?.groupId.toString() ?? null,
      installmentNumber: transaction.installment?.number ?? null,
      installmentTotal: transaction.installment?.total ?? null,
      recurrenceId: transaction.recurrenceId?.toString() ?? null,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
    };
  }
}
