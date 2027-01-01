import { FakeEncrypter } from '@test/identity/cryptography/fake-encrypter';
import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryRefreshTokensRepository } from '@test/identity/inMemory/repositories/in-memory-refresh-tokens-repository';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { SessionIssuer } from '@/modules/identity/domain/application/services/session-issuer';
import { InvalidRefreshTokenError } from '@/modules/identity/domain/application/usecases/errors/invalid-refresh-token-error';
import { RefreshSessionUseCase } from '@/modules/identity/domain/application/usecases/refresh-session';
import { RefreshToken } from '@/modules/identity/domain/enterprise/entities/refresh-token';
import { hashOpaqueToken } from '@/modules/identity/domain/application/cryptography/opaque-token';

let usersRepository: InMemoryUsersRepository;
let refreshTokensRepository: InMemoryRefreshTokensRepository;
let sessionIssuer: SessionIssuer;
let sut: RefreshSessionUseCase;

describe('Refresh Session', () => {
  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    refreshTokensRepository = new InMemoryRefreshTokensRepository();
    sessionIssuer = new SessionIssuer(new FakeEncrypter(), refreshTokensRepository);
    sut = new RefreshSessionUseCase(usersRepository, refreshTokensRepository, sessionIssuer);
  });

  it('should rotate the refresh token and issue a new access token', async () => {
    const user = makeUser();
    usersRepository.items.push(user);
    const { refreshToken } = await sessionIssuer.issue(user);

    const result = await sut.execute({ refreshToken });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.refreshToken).not.toBe(refreshToken);
      expect(JSON.parse(result.value.accessToken)).toMatchObject({ sub: user.id.toString(), ver: 0 });
    }
    expect(refreshTokensRepository.items).toHaveLength(2);
    expect(refreshTokensRepository.items[0].isUsed()).toBe(true);
    expect(refreshTokensRepository.items[1].isUsed()).toBe(false);
  });

  it('should revoke every session when a used refresh token is reused', async () => {
    const user = makeUser();
    usersRepository.items.push(user);
    const { refreshToken: first } = await sessionIssuer.issue(user);

    const rotated = await sut.execute({ refreshToken: first });
    const reuse = await sut.execute({ refreshToken: first });

    expect(reuse.value).toBeInstanceOf(InvalidRefreshTokenError);
    expect(user.tokenVersion).toBe(1);
    expect(refreshTokensRepository.items).toHaveLength(0);

    // O token da rotação também morreu junto
    if (rotated.isRight()) {
      expect((await sut.execute({ refreshToken: rotated.value.refreshToken })).isLeft()).toBe(true);
    }
  });

  it('should reject an unknown token', async () => {
    const result = await sut.execute({ refreshToken: 'unknown' });

    expect(result.value).toBeInstanceOf(InvalidRefreshTokenError);
  });

  it('should reject an expired token', async () => {
    const user = makeUser();
    usersRepository.items.push(user);
    refreshTokensRepository.items.push(
      RefreshToken.create({
        userId: user.id,
        tokenHash: hashOpaqueToken('expired'),
        tokenVersion: 0,
        expiresAt: new Date(Date.now() - 1000),
      }),
    );

    const result = await sut.execute({ refreshToken: 'expired' });

    expect(result.value).toBeInstanceOf(InvalidRefreshTokenError);
  });

  it('should reject a token issued before the tokens were revoked', async () => {
    const user = makeUser();
    usersRepository.items.push(user);
    const { refreshToken } = await sessionIssuer.issue(user);

    user.revokeTokens();

    expect((await sut.execute({ refreshToken })).value).toBeInstanceOf(InvalidRefreshTokenError);
  });

  it('should reject a token of an inactive user', async () => {
    const user = makeUser();
    usersRepository.items.push(user);
    const { refreshToken } = await sessionIssuer.issue(user);

    user.disable();

    expect((await sut.execute({ refreshToken })).value).toBeInstanceOf(InvalidRefreshTokenError);
  });
});
