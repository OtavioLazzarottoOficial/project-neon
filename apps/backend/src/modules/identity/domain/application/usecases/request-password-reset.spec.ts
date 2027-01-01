import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryPasswordResetTokensRepository } from '@test/identity/inMemory/repositories/in-memory-password-reset-tokens-repository';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { FakePasswordResetMailer } from '@test/identity/mail/fake-password-reset-mailer';
import { hashPasswordResetToken } from '@/modules/identity/domain/application/cryptography/password-reset-token';
import {
  PASSWORD_RESET_TOKEN_TTL_MS,
  RequestPasswordResetUseCase,
} from '@/modules/identity/domain/application/usecases/request-password-reset';

let usersRepository: InMemoryUsersRepository;
let tokensRepository: InMemoryPasswordResetTokensRepository;
let mailer: FakePasswordResetMailer;
let sut: RequestPasswordResetUseCase;

describe('Request Password Reset', () => {
  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    tokensRepository = new InMemoryPasswordResetTokensRepository();
    mailer = new FakePasswordResetMailer();
    sut = new RequestPasswordResetUseCase(usersRepository, tokensRepository, mailer);
  });

  it('should send an email with a token and store only its hash', async () => {
    const user = makeUser({ name: 'John Doe', email: 'john@doe.com' });
    usersRepository.items.push(user);

    const before = Date.now();
    const result = await sut.execute({ email: 'john@doe.com' });

    expect(result.isRight()).toBe(true);
    expect(mailer.sent).toHaveLength(1);

    const email = mailer.sent[0];
    expect(email).toMatchObject({ to: 'john@doe.com', name: 'John Doe' });
    expect(email.token).toMatch(/^[0-9a-f]{64}$/);

    expect(tokensRepository.items).toHaveLength(1);
    const stored = tokensRepository.items[0];
    expect(stored.userId.equals(user.id)).toBe(true);
    expect(stored.tokenHash).toBe(hashPasswordResetToken(email.token));
    expect(stored.tokenHash).not.toBe(email.token);
    expect(stored.expiresAt.getTime()).toBeGreaterThanOrEqual(before + PASSWORD_RESET_TOKEN_TTL_MS);
  });

  it('should invalidate previous tokens when a new reset is requested', async () => {
    usersRepository.items.push(makeUser({ email: 'john@doe.com' }));

    await sut.execute({ email: 'john@doe.com' });
    await sut.execute({ email: 'john@doe.com' });

    expect(mailer.sent).toHaveLength(2);
    expect(tokensRepository.items).toHaveLength(1);
    expect(tokensRepository.items[0].tokenHash).toBe(hashPasswordResetToken(mailer.sent[1].token));
  });

  it('should succeed silently for an unknown email', async () => {
    const result = await sut.execute({ email: 'nobody@doe.com' });

    expect(result.isRight()).toBe(true);
    expect(mailer.sent).toHaveLength(0);
    expect(tokensRepository.items).toHaveLength(0);
  });

  it('should succeed silently for an inactive user', async () => {
    usersRepository.items.push(makeUser({ email: 'inactive@doe.com', active: false }));

    const result = await sut.execute({ email: 'inactive@doe.com' });

    expect(result.isRight()).toBe(true);
    expect(mailer.sent).toHaveLength(0);
  });
});
