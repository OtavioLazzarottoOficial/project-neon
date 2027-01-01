import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { LogoutAllUseCase } from '@/modules/identity/domain/application/usecases/logout-all';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: LogoutAllUseCase;

describe('Logout All', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new LogoutAllUseCase(inMemoryUsersRepository);
  });

  it('should revoke all tokens of the user', async () => {
    const user = makeUser({ password: 'hash' });
    const other = makeUser();
    inMemoryUsersRepository.items.push(user, other);

    const result = await sut.execute({ userId: user.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(user.tokenVersion).toBe(1);
    expect(user.password).toBe('hash');
    expect(other.tokenVersion).toBe(0);
  });

  it('should return ResourceNotFoundError for an unknown user', async () => {
    const result = await sut.execute({ userId: 'missing' });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
