import { PasswordResetTokensRepository } from '@/modules/identity/domain/application/repositories/password-reset-tokens-repository';
import { PasswordResetToken } from '@/modules/identity/domain/enterprise/entities/password-reset-token';

export class InMemoryPasswordResetTokensRepository implements PasswordResetTokensRepository {
  public items: PasswordResetToken[] = [];

  async create(token: PasswordResetToken) {
    this.items.push(token);
  }

  async findByTokenHash(tokenHash: string) {
    return this.items.find((item) => item.tokenHash === tokenHash) ?? null;
  }

  async deleteManyByUserId(userId: string) {
    this.items = this.items.filter((item) => item.userId.toString() !== userId);
  }
}
