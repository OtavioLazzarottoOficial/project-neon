import { FakeHasher } from '@test/identity/cryptography/fake-hasher';
import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteOwnAccountUseCase } from '@/modules/identity/domain/application/usecases/delete-own-account';
import { InvalidCurrentPasswordError } from '@/modules/identity/domain/application/usecases/errors/invalid-current-password-error';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let fakeHasher: FakeHasher;
let sut: DeleteOwnAccountUseCase;

describe('Delete Own Account', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    fakeHasher = new FakeHasher();
    sut = new DeleteOwnAccountUseCase(inMemoryUsersRepository, fakeHasher);
  });

  it('should delete the own account when the password is correct', async () => {
    const user = makeUser({ password: await fakeHasher.hash('123456') });
    const other = makeUser();
    inMemoryUsersRepository.items.push(user, other);

    const result = await sut.execute({ userId: user.id.toString(), password: '123456' });

    expect(result.isRight()).toBe(true);
    expect(inMemoryUsersRepository.items).toEqual([other]);
  });

  it('should not delete when the password is wrong', async () => {
    const user = makeUser({ password: await fakeHasher.hash('123456') });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({ userId: user.id.toString(), password: 'wrong-password' });

    expect(result.value).toBeInstanceOf(InvalidCurrentPasswordError);
    expect(inMemoryUsersRepository.items).toHaveLength(1);
  });

  it('should let an admin delete its own account when another active admin exists', async () => {
    const admin = makeUser({ roles: Roles.ADMIN, password: await fakeHasher.hash('123456') });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN }));

    const result = await sut.execute({ userId: admin.id.toString(), password: '123456' });

    expect(result.isRight()).toBe(true);
    expect(inMemoryUsersRepository.items).toHaveLength(1);
  });

  it('should not let the last active admin delete its own account', async () => {
    const admin = makeUser({ roles: Roles.ADMIN, password: await fakeHasher.hash('123456') });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.EMPLOYEE }));

    const result = await sut.execute({ userId: admin.id.toString(), password: '123456' });

    expect(result.value).toBeInstanceOf(LastAdminError);
    expect(inMemoryUsersRepository.items).toHaveLength(2);
  });

  it('should return ResourceNotFoundError for an unknown user', async () => {
    const result = await sut.execute({ userId: 'missing', password: '123456' });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
