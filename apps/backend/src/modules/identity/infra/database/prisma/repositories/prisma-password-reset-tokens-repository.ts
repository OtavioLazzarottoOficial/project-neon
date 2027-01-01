import { injectable } from 'tsyringe';
import { PasswordResetTokensRepository } from '@/modules/identity/domain/application/repositories/password-reset-tokens-repository';
import { PasswordResetToken } from '@/modules/identity/domain/enterprise/entities/password-reset-token';
import { PrismaPasswordResetTokenMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-password-reset-token-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaPasswordResetTokensRepository implements PasswordResetTokensRepository {
  constructor(private prisma: PrismaService) {}

  async create(token: PasswordResetToken): Promise<void> {
    await this.prisma.passwordResetToken.create({
      data: PrismaPasswordResetTokenMapper.toPrisma(token),
    });
  }

  async findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null> {
    const token = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    return token ? PrismaPasswordResetTokenMapper.toDomain(token) : null;
  }

  async deleteManyByUserId(userId: string): Promise<void> {
    await this.prisma.passwordResetToken.deleteMany({ where: { userId } });
  }
}
