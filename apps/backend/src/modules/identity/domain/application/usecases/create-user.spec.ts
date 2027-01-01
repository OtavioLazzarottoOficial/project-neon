import { FakeHasher } from '@test/identity/cryptography/fake-hasher';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { CreateUserUseCase } from '@/modules/identity/domain/application/usecases/create-user';
import { UserAlreadyExistsError } from '@/modules/identity/domain/application/usecases/errors/user-already-exists-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let fakeHasher: FakeHasher;
let sut: CreateUserUseCase;

const newUser = {
  name: 'John Doe',
  email: 'john@doe.com',
  password: '123456',
  roles: Roles.EMPLOYEE,
};

describe('Create User', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    fakeHasher = new FakeHasher();
    sut = new CreateUserUseCase(inMemoryUsersRepository, fakeHasher);
  });

  it('should be able to create a new user', async () => {
    const result = await sut.execute(newUser);

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      user: inMemoryUsersRepository.items[0],
    });
    expect(inMemoryUsersRepository.items[0].active).toBe(true);
  });

  it('should hash user password upon registration', async () => {
    const result = await sut.execute(newUser);

    const hashedPassword = await fakeHasher.hash('123456');

    expect(result.isRight()).toBe(true);
    expect(inMemoryUsersRepository.items[0].password).toEqual(hashedPassword);
  });

  it('should not create a user with an email already in use', async () => {
    await sut.execute(newUser);

    const result = await sut.execute(newUser);

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(UserAlreadyExistsError);
    expect(inMemoryUsersRepository.items).toHaveLength(1);
  });
});
