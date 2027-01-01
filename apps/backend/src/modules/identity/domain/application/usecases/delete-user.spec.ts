import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteUserUseCase } from '@/modules/identity/domain/application/usecases/delete-user';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { OwnAccountDeletionError } from '@/modules/identity/domain/application/usecases/errors/own-account-deletion-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: DeleteUserUseCase;

describe('Delete User', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new DeleteUserUseCase(inMemoryUsersRepository);
  });

  it('should be able to delete a user', async () => {
    const user = makeUser();
    const otherUser = makeUser();
    inMemoryUsersRepository.items.push(user, otherUser);

    const result = await sut.execute({ actorId: 'another-admin', userId: user.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(inMemoryUsersRepository.items).toEqual([otherUser]);
  });

  it('should return ResourceNotFoundError when the user does not exist', async () => {
    inMemoryUsersRepository.items.push(makeUser());

    const result = await sut.execute({ actorId: 'another-admin', userId: 'missing-id' });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(inMemoryUsersRepository.items).toHaveLength(1);
  });

  it('should not delete the last active admin', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.EMPLOYEE }));

    const result = await sut.execute({ actorId: 'another-admin', userId: admin.id.toString() });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(LastAdminError);
    expect(inMemoryUsersRepository.items).toHaveLength(2);
  });

  it('should delete an admin when another active admin exists', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN }));

    const result = await sut.execute({ actorId: 'another-admin', userId: admin.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(inMemoryUsersRepository.items).toHaveLength(1);
  });

  it('should not let a user delete its own account', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN }));

    const result = await sut.execute({
      actorId: admin.id.toString(),
      userId: admin.id.toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(OwnAccountDeletionError);
    expect(inMemoryUsersRepository.items).toHaveLength(2);
  });
});
