import { injectable } from 'tsyringe';
import { RefreshTokensRepository } from '@/modules/identity/domain/application/repositories/refresh-tokens-repository';
import { RefreshToken } from '@/modules/identity/domain/enterprise/entities/refresh-token';
import { PrismaRefreshTokenMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-refresh-token-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaRefreshTokensRepository implements RefreshTokensRepository {
  constructor(private prisma: PrismaService) {}

  async create(token: RefreshToken): Promise<void> {
    await this.prisma.refreshToken.create({ data: PrismaRefreshTokenMapper.toPrisma(token) });
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const token = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    return token ? PrismaRefreshTokenMapper.toDomain(token) : null;
  }

  async markAsUsed(id: string, usedAt: Date): Promise<boolean> {
    // UPDATE ... WHERE used_at IS NULL: só uma requisição concorrente consegue
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt },
    });
    return count === 1;
  }

  async deleteByTokenHash(tokenHash: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { tokenHash } });
  }

  async deleteManyByUserId(userId: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }

  async deleteExpiredByUserId(userId: string, now: Date): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { userId, expiresAt: { lte: now } } });
  }
}
