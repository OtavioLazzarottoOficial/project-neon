import { FakeEncrypter } from '@test/identity/cryptography/fake-encrypter';
import { FakeHasher } from '@test/identity/cryptography/fake-hasher';
import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryRefreshTokensRepository } from '@test/identity/inMemory/repositories/in-memory-refresh-tokens-repository';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { SessionIssuer } from '@/modules/identity/domain/application/services/session-issuer';
import { AuthenticateUserUseCase } from '@/modules/identity/domain/application/usecases/authenticate-user';
import { WrongCredentialsError } from '@/modules/identity/domain/application/usecases/errors/wrong-credentials-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let fakeHasher: FakeHasher;
let fakeEncrypter: FakeEncrypter;
let sut: AuthenticateUserUseCase;

describe('Authenticate User', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    fakeHasher = new FakeHasher();
    fakeEncrypter = new FakeEncrypter();
    sut = new AuthenticateUserUseCase(
      inMemoryUsersRepository,
      fakeHasher,
      new SessionIssuer(fakeEncrypter, new InMemoryRefreshTokensRepository()),
    );
  });

  it('should be able to authenticate a user', async () => {
    const user = makeUser({
      email: 'john@doe.com',
      password: await fakeHasher.hash('123456'),
      roles: Roles.ADMIN,
    });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({ email: 'john@doe.com', password: '123456' });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ accessToken: expect.any(String), refreshToken: expect.stringMatching(/^[0-9a-f]{64}$/) });
    if (result.isRight()) {
      expect(JSON.parse(result.value.accessToken)).toEqual({
        sub: user.id.toString(),
        role: 'ADMIN',
        ver: 0,
      });
    }
  });

  it('should not authenticate with a wrong password', async () => {
    inMemoryUsersRepository.items.push(
      makeUser({ email: 'john@doe.com', password: await fakeHasher.hash('123456') }),
    );

    const result = await sut.execute({ email: 'john@doe.com', password: 'wrong-password' });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(WrongCredentialsError);
  });

  it('should not authenticate an unknown email', async () => {
    const result = await sut.execute({ email: 'nobody@doe.com', password: '123456' });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(WrongCredentialsError);
  });

  it('should not authenticate an inactive user', async () => {
    inMemoryUsersRepository.items.push(
      makeUser({
        email: 'inactive@doe.com',
        active: false,
        password: await fakeHasher.hash('123456'),
      }),
    );

    const result = await sut.execute({ email: 'inactive@doe.com', password: '123456' });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(WrongCredentialsError);
  });
});
