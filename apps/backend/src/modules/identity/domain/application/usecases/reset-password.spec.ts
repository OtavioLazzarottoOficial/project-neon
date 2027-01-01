import { FakeHasher } from '@test/identity/cryptography/fake-hasher';
import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryPasswordResetTokensRepository } from '@test/identity/inMemory/repositories/in-memory-password-reset-tokens-repository';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { hashPasswordResetToken } from '@/modules/identity/domain/application/cryptography/password-reset-token';
import { InvalidPasswordResetTokenError } from '@/modules/identity/domain/application/usecases/errors/invalid-password-reset-token-error';
import { ResetPasswordUseCase } from '@/modules/identity/domain/application/usecases/reset-password';
import { User } from '@/modules/identity/domain/enterprise/entities/user';
import { PasswordResetToken } from '@/modules/identity/domain/enterprise/entities/password-reset-token';

let usersRepository: InMemoryUsersRepository;
let tokensRepository: InMemoryPasswordResetTokensRepository;
let fakeHasher: FakeHasher;
let sut: ResetPasswordUseCase;

function addToken(user: User, token: string, expiresAt = new Date(Date.now() + 60_000)) {
  tokensRepository.items.push(
    PasswordResetToken.create({ userId: user.id, tokenHash: hashPasswordResetToken(token), expiresAt }),
  );
}

describe('Reset Password', () => {
  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    tokensRepository = new InMemoryPasswordResetTokensRepository();
    fakeHasher = new FakeHasher();
    sut = new ResetPasswordUseCase(usersRepository, tokensRepository, fakeHasher);
  });

  it('should reset the password and consume the token', async () => {
    const user = makeUser({ password: 'old-hash' });
    usersRepository.items.push(user);
    addToken(user, 'valid-token');

    const result = await sut.execute({ token: 'valid-token', newPassword: 'new-password' });

    expect(result.isRight()).toBe(true);
    expect(user.password).toBe(await fakeHasher.hash('new-password'));
    expect(user.tokenVersion).toBe(1);
    expect(tokensRepository.items).toHaveLength(0);

    const reuse = await sut.execute({ token: 'valid-token', newPassword: 'another-password' });
    expect(reuse.value).toBeInstanceOf(InvalidPasswordResetTokenError);
  });

  it('should reject an unknown token', async () => {
    const result = await sut.execute({ token: 'unknown-token', newPassword: 'new-password' });

    expect(result.value).toBeInstanceOf(InvalidPasswordResetTokenError);
  });

  it('should reject an expired token without changing the password', async () => {
    const user = makeUser({ password: 'old-hash' });
    usersRepository.items.push(user);
    addToken(user, 'expired-token', new Date(Date.now() - 1000));

    const result = await sut.execute({ token: 'expired-token', newPassword: 'new-password' });

    expect(result.value).toBeInstanceOf(InvalidPasswordResetTokenError);
    expect(user.password).toBe('old-hash');
  });

  it('should reject a token of an inactive user', async () => {
    const user = makeUser({ password: 'old-hash', active: false });
    usersRepository.items.push(user);
    addToken(user, 'valid-token');

    const result = await sut.execute({ token: 'valid-token', newPassword: 'new-password' });

    expect(result.value).toBeInstanceOf(InvalidPasswordResetTokenError);
    expect(user.password).toBe('old-hash');
  });
});
