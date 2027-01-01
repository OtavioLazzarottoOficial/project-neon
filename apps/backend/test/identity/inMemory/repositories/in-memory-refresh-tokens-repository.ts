import { RefreshTokensRepository } from '@/modules/identity/domain/application/repositories/refresh-tokens-repository';
import { RefreshToken } from '@/modules/identity/domain/enterprise/entities/refresh-token';

export class InMemoryRefreshTokensRepository implements RefreshTokensRepository {
  public items: RefreshToken[] = [];

  async create(token: RefreshToken) {
    this.items.push(token);
  }

  async findByTokenHash(tokenHash: string) {
    const token = this.items.find((item) => item.tokenHash === tokenHash);
    // Devolve uma cópia, como um banco faria
    return token ? RefreshToken.create({ ...token['props'] }, token.id) : null;
  }

  async markAsUsed(id: string, usedAt: Date) {
    const index = this.items.findIndex((item) => item.id.toString() === id && !item.isUsed());
    if (index < 0) return false;
    const token = this.items[index];
    this.items[index] = RefreshToken.create({ ...token['props'], usedAt }, token.id);
    return true;
  }

  async deleteByTokenHash(tokenHash: string) {
    this.items = this.items.filter((item) => item.tokenHash !== tokenHash);
  }

  async deleteManyByUserId(userId: string) {
    this.items = this.items.filter((item) => item.userId.toString() !== userId);
  }

  async deleteExpiredByUserId(userId: string, now: Date) {
    this.items = this.items.filter((item) => item.userId.toString() !== userId || !item.isExpired(now));
  }
}
