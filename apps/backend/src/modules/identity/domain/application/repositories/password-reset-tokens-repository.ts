import { PasswordResetToken } from '@/modules/identity/domain/enterprise/entities/password-reset-token';

export abstract class PasswordResetTokensRepository {
  abstract create(token: PasswordResetToken): Promise<void>;
  abstract findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null>;
  abstract deleteManyByUserId(userId: string): Promise<void>;
}
