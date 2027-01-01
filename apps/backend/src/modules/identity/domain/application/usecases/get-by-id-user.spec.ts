import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { GetUserByIdUseCase } from '@/modules/identity/domain/application/usecases/get-by-id-user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: GetUserByIdUseCase;

describe('Get User By Id', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new GetUserByIdUseCase(inMemoryUsersRepository);
  });

  it('should be able to get a user by id', async () => {
    const user = makeUser();
    inMemoryUsersRepository.items.push(makeUser(), user);

    const result = await sut.execute({ id: user.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ user });
  });

  it('should return ResourceNotFoundError when the user does not exist', async () => {
    const result = await sut.execute({ id: 'missing-id' });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
