import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';
import { Account as PrismaAccount, Prisma } from '@/generated/prisma/client';

export class PrismaAccountMapper {
  static toDomain(raw: PrismaAccount) {
    return Account.create(
      {
        userId: new UniqueEntityID(raw.userId),
        name: raw.name,
        type: raw.type as AccountType,
        color: raw.color as CategoryColor,
        initialBalance: raw.initialBalance,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(account: Account): Prisma.AccountUncheckedCreateInput {
    return {
      id: account.id.toString(),
      userId: account.userId.toString(),
      name: account.name,
      type: account.type,
      color: account.color,
      initialBalance: account.initialBalance,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
    };
  }
}
