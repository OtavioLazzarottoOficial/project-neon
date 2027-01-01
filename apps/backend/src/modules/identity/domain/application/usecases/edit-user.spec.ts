import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditUserUseCase } from '@/modules/identity/domain/application/usecases/edit-user';
import { UserAlreadyExistsError } from '@/modules/identity/domain/application/usecases/errors/user-already-exists-error';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: EditUserUseCase;

describe('Edit User', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new EditUserUseCase(inMemoryUsersRepository);
  });

  it('should be able to edit a user', async () => {
    const user = makeUser({ name: 'John Doe', email: 'john@doe.com' });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({
      userId: user.id.toString(),
      name: 'John Updated',
      email: 'john.updated@doe.com',
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryUsersRepository.items[0]).toMatchObject({
      name: 'John Updated',
      email: 'john.updated@doe.com',
    });
    expect(inMemoryUsersRepository.items[0].updatedAt).toBeInstanceOf(Date);
  });

  it('should allow keeping the same email', async () => {
    const user = makeUser({ email: 'john@doe.com' });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({
      userId: user.id.toString(),
      name: 'New Name',
      email: 'john@doe.com',
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryUsersRepository.items[0].name).toBe('New Name');
  });

  it('should not allow using an email that belongs to another user', async () => {
    const user = makeUser({ email: 'john@doe.com' });
    inMemoryUsersRepository.items.push(user, makeUser({ email: 'jane@doe.com' }));

    const result = await sut.execute({
      userId: user.id.toString(),
      name: 'John',
      email: 'jane@doe.com',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(UserAlreadyExistsError);
    expect(inMemoryUsersRepository.items[0].email).toBe('john@doe.com');
  });

  it('should return ResourceNotFoundError when the user does not exist', async () => {
    const result = await sut.execute({
      userId: 'missing-id',
      name: 'John',
      email: 'john@doe.com',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
