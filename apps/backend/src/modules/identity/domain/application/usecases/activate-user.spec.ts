import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ActivateUserUseCase } from '@/modules/identity/domain/application/usecases/activate-user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: ActivateUserUseCase;

describe('Activate User', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new ActivateUserUseCase(inMemoryUsersRepository);
  });

  it('should activate an inactive user', async () => {
    const user = makeUser({ active: false });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({ userId: user.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(user.active).toBe(true);
    expect(user.updatedAt).toBeInstanceOf(Date);
  });

  it('should do nothing when the user is already active', async () => {
    const user = makeUser({ active: true });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({ userId: user.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(user.updatedAt).toBeNull();
  });

  it('should return ResourceNotFoundError for an unknown user', async () => {
    const result = await sut.execute({ userId: 'missing' });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
