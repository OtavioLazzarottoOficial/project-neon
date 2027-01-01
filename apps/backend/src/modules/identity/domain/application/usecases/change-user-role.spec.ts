import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ChangeUserRoleUseCase } from '@/modules/identity/domain/application/usecases/change-user-role';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { OwnAccountChangeError } from '@/modules/identity/domain/application/usecases/errors/own-account-change-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: ChangeUserRoleUseCase;

describe('Change User Role', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new ChangeUserRoleUseCase(inMemoryUsersRepository);
  });

  it('should promote an employee to admin', async () => {
    const employee = makeUser({ roles: Roles.EMPLOYEE });
    inMemoryUsersRepository.items.push(makeUser({ roles: Roles.ADMIN }), employee);

    const result = await sut.execute({ actorId: 'another-admin', userId: employee.id.toString(), role: Roles.ADMIN });

    expect(result.isRight()).toBe(true);
    expect(employee.roles).toBe(Roles.ADMIN);
  });

  it('should demote an admin when another active admin exists', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN }));

    const result = await sut.execute({ actorId: 'another-admin', userId: admin.id.toString(), role: Roles.EMPLOYEE });

    expect(result.isRight()).toBe(true);
    expect(admin.roles).toBe(Roles.EMPLOYEE);
  });

  it('should not demote the last active admin', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.EMPLOYEE }));

    const result = await sut.execute({ actorId: 'another-admin', userId: admin.id.toString(), role: Roles.EMPLOYEE });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(LastAdminError);
    expect(admin.roles).toBe(Roles.ADMIN);
  });

  it('should not count inactive admins as remaining admins', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN, active: false }));

    const result = await sut.execute({ actorId: 'another-admin', userId: admin.id.toString(), role: Roles.EMPLOYEE });

    expect(result.value).toBeInstanceOf(LastAdminError);
    expect(admin.roles).toBe(Roles.ADMIN);
  });

  it('should do nothing when the role is already the same', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin);

    const result = await sut.execute({ actorId: 'another-admin', userId: admin.id.toString(), role: Roles.ADMIN });

    expect(result.isRight()).toBe(true);
    expect(admin.updatedAt).toBeNull();
  });

  it('should return ResourceNotFoundError for an unknown user', async () => {
    const result = await sut.execute({ actorId: 'another-admin', userId: 'missing', role: Roles.ADMIN });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it('should not let a user change its own role', async () => {
    const admin = makeUser({ roles: Roles.ADMIN });
    inMemoryUsersRepository.items.push(admin, makeUser({ roles: Roles.ADMIN }));

    const result = await sut.execute({
      actorId: admin.id.toString(),
      userId: admin.id.toString(),
      role: Roles.EMPLOYEE,
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(OwnAccountChangeError);
    expect(admin.roles).toBe(Roles.ADMIN);
  });
});
