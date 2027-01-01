import { FakeEncrypter } from '@test/identity/cryptography/fake-encrypter';
import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryRefreshTokensRepository } from '@test/identity/inMemory/repositories/in-memory-refresh-tokens-repository';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { SessionIssuer } from '@/modules/identity/domain/application/services/session-issuer';
import { LogoutSessionUseCase } from '@/modules/identity/domain/application/usecases/logout-session';
import { RefreshSessionUseCase } from '@/modules/identity/domain/application/usecases/refresh-session';

let usersRepository: InMemoryUsersRepository;
let refreshTokensRepository: InMemoryRefreshTokensRepository;
let sessionIssuer: SessionIssuer;
let sut: LogoutSessionUseCase;

describe('Logout Session', () => {
  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    refreshTokensRepository = new InMemoryRefreshTokensRepository();
    sessionIssuer = new SessionIssuer(new FakeEncrypter(), refreshTokensRepository);
    sut = new LogoutSessionUseCase(refreshTokensRepository);
  });

  it('should end only the session of the given refresh token', async () => {
    const user = makeUser();
    usersRepository.items.push(user);
    const current = await sessionIssuer.issue(user);
    const other = await sessionIssuer.issue(user);

    const result = await sut.execute({ refreshToken: current.refreshToken });

    expect(result.isRight()).toBe(true);
    expect(refreshTokensRepository.items).toHaveLength(1);

    const refresh = new RefreshSessionUseCase(usersRepository, refreshTokensRepository, sessionIssuer);
    expect((await refresh.execute({ refreshToken: current.refreshToken })).isLeft()).toBe(true);
    expect((await refresh.execute({ refreshToken: other.refreshToken })).isRight()).toBe(true);
    expect(user.tokenVersion).toBe(0);
  });

  it('should succeed for an unknown or already removed token', async () => {
    expect((await sut.execute({ refreshToken: 'unknown' })).isRight()).toBe(true);
  });
});
