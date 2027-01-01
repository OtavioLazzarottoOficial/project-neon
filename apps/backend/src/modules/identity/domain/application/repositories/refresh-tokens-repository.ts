import { RefreshToken } from '@/modules/identity/domain/enterprise/entities/refresh-token';

export abstract class RefreshTokensRepository {
  abstract create(token: RefreshToken): Promise<void>;
  abstract findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  /**
   * Marca o token como usado só se ele ainda não foi usado, de forma atômica.
   * Retorna false se outra requisição usou o token antes.
   */
  abstract markAsUsed(id: string, usedAt: Date): Promise<boolean>;
  abstract deleteByTokenHash(tokenHash: string): Promise<void>;
  abstract deleteManyByUserId(userId: string): Promise<void>;
  /** Apaga os tokens vencidos do usuário (limpeza). */
  abstract deleteExpiredByUserId(userId: string, now: Date): Promise<void>;
}
