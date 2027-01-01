import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Transfer } from '@/modules/finance/domain/enterprise/entities/transfer';
import { Prisma, Transfer as PrismaTransfer } from '@/generated/prisma/client';

export class PrismaTransferMapper {
  static toDomain(raw: PrismaTransfer) {
    return Transfer.create(
      {
        userId: new UniqueEntityID(raw.userId),
        fromAccountId: new UniqueEntityID(raw.fromAccountId),
        toAccountId: new UniqueEntityID(raw.toAccountId),
        amount: raw.amount,
        date: raw.date,
        description: raw.description,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(transfer: Transfer): Prisma.TransferUncheckedCreateInput {
    return {
      id: transfer.id.toString(),
      userId: transfer.userId.toString(),
      fromAccountId: transfer.fromAccountId.toString(),
      toAccountId: transfer.toAccountId.toString(),
      amount: transfer.amount,
      date: transfer.date,
      description: transfer.description,
      createdAt: transfer.createdAt,
      updatedAt: transfer.updatedAt,
    };
  }
}
