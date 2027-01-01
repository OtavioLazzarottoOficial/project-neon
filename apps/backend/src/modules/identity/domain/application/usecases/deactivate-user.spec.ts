import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeactivateUserUseCase } from '@/modules/identity/domain/application/usecases/deactivate-user';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { OwnAccountChangeError } from '@/modules/identity/domain/application/usecases/errors/own-account-change-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: DeactivateUserUseCase;

describe('Deactivate User', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new DeactivateUserUseCase(inMemoryUsersRepository);
  });

  it('should deactivate an active user', async () => {
    const user = makeUser({ active: true });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({ actorId: 'admin-id', userId: user.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(user.active).toBe(false);
    expect(user.updatedAt).toBeInstanceOf(Date);
  });

  it('should deactivate an admin when another active admin exists', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN }));

    const result = await sut.execute({ actorId: 'admin-id', userId: admin.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(admin.active).toBe(false);
  });

  it('should not let a user deactivate its own account', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN }));

    const result = await sut.execute({ actorId: admin.id.toString(), userId: admin.id.toString() });

    expect(result.value).toBeInstanceOf(OwnAccountChangeError);
    expect(admin.active).toBe(true);
  });

  it('should not deactivate the last active admin', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN, active: false }));

    const result = await sut.execute({ actorId: 'admin-id', userId: admin.id.toString() });

    expect(result.value).toBeInstanceOf(LastAdminError);
    expect(admin.active).toBe(true);
  });

  it('should do nothing when the user is already inactive', async () => {
    const user = makeUser({ active: false });
    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({ actorId: 'admin-id', userId: user.id.toString() });

    expect(result.isRight()).toBe(true);
    expect(user.updatedAt).toBeNull();
  });

  it('should return ResourceNotFoundError for an unknown user', async () => {
    const result = await sut.execute({ actorId: 'admin-id', userId: 'missing' });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
