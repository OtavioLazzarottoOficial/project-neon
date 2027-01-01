import { FakeEncrypter } from '@test/identity/cryptography/fake-encrypter';
import { FakeHasher } from '@test/identity/cryptography/fake-hasher';
import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryRefreshTokensRepository } from '@test/identity/inMemory/repositories/in-memory-refresh-tokens-repository';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { SessionIssuer } from '@/modules/identity/domain/application/services/session-issuer';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ChangeOwnPasswordUseCase } from '@/modules/identity/domain/application/usecases/change-own-password';
import { InvalidCurrentPasswordError } from '@/modules/identity/domain/application/usecases/errors/invalid-current-password-error';

let inMemoryUsersRepository: InMemoryUsersRepository;
let fakeHasher: FakeHasher;
let sut: ChangeOwnPasswordUseCase;

describe('Change Own Password', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    fakeHasher = new FakeHasher();
    sut = new ChangeOwnPasswordUseCase(
      inMemoryUsersRepository,
      fakeHasher,
      fakeHasher,
      new SessionIssuer(new FakeEncrypter(), new InMemoryRefreshTokensRepository()),
    );
  });

  it('should change the password, storing the new hash', async () => {
    const user = makeUser({ password: await fakeHasher.hash('old-password') });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({
      userId: user.id.toString(),
      currentPassword: 'old-password',
      newPassword: 'new-password',
    });

    expect(result.isRight()).toBe(true);
    expect(user.password).toBe(await fakeHasher.hash('new-password'));
    expect(user.updatedAt).toBeInstanceOf(Date);
    expect(user.tokenVersion).toBe(1);

    // Devolve um token novo, já com a versão nova
    if (result.isRight()) {
      expect(JSON.parse(result.value.accessToken)).toEqual({
        sub: user.id.toString(),
        role: user.roles,
        ver: 1,
      });
    }
  });

  it('should not change the password when the current password is wrong', async () => {
    const oldHash = await fakeHasher.hash('old-password');
    const user = makeUser({ password: oldHash });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({
      userId: user.id.toString(),
      currentPassword: 'wrong-password',
      newPassword: 'new-password',
    });

    expect(result.value).toBeInstanceOf(InvalidCurrentPasswordError);
    expect(user.password).toBe(oldHash);
    expect(user.updatedAt).toBeNull();
    expect(user.tokenVersion).toBe(0);
  });

  it('should return ResourceNotFoundError for an unknown user', async () => {
    const result = await sut.execute({
      userId: 'missing',
      currentPassword: 'old-password',
      newPassword: 'new-password',
    });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
