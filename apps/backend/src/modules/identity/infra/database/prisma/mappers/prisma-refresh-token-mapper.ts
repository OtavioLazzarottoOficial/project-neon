import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { RefreshToken } from '@/modules/identity/domain/enterprise/entities/refresh-token';
import { Prisma, RefreshToken as PrismaRefreshToken } from '@/generated/prisma/client';

export class PrismaRefreshTokenMapper {
  static toDomain(raw: PrismaRefreshToken) {
    return RefreshToken.create(
      {
        userId: new UniqueEntityID(raw.userId),
        tokenHash: raw.tokenHash,
        tokenVersion: raw.tokenVersion,
        expiresAt: raw.expiresAt,
        usedAt: raw.usedAt,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(token: RefreshToken): Prisma.RefreshTokenUncheckedCreateInput {
    return {
      id: token.id.toString(),
      userId: token.userId.toString(),
      tokenHash: token.tokenHash,
      tokenVersion: token.tokenVersion,
      expiresAt: token.expiresAt,
      usedAt: token.usedAt,
      createdAt: token.createdAt,
    };
  }
}
