import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { PasswordResetToken } from '@/modules/identity/domain/enterprise/entities/password-reset-token';

describe('PasswordResetToken entity', () => {
  it('knows when it is expired', () => {
    const expiresAt = new Date('2026-01-01T12:00:00Z');
    const token = PasswordResetToken.create({ userId: new UniqueEntityID(), tokenHash: 'hash', expiresAt });

    expect(token.isExpired(new Date('2026-01-01T11:59:59Z'))).toBe(false);
    expect(token.isExpired(new Date('2026-01-01T12:00:00Z'))).toBe(true);
    expect(token.createdAt).toBeInstanceOf(Date);
  });
});
