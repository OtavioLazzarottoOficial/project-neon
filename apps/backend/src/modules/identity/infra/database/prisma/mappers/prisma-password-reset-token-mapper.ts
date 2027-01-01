import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { PasswordResetToken } from '@/modules/identity/domain/enterprise/entities/password-reset-token';
import { Prisma, PasswordResetToken as PrismaPasswordResetToken } from '@/generated/prisma/client';

export class PrismaPasswordResetTokenMapper {
  static toDomain(raw: PrismaPasswordResetToken) {
    return PasswordResetToken.create(
      {
        userId: new UniqueEntityID(raw.userId),
        tokenHash: raw.tokenHash,
        expiresAt: raw.expiresAt,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(token: PasswordResetToken): Prisma.PasswordResetTokenUncheckedCreateInput {
    return {
      id: token.id.toString(),
      userId: token.userId.toString(),
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
      createdAt: token.createdAt,
    };
  }
}
