import { makeUser } from '@test/identity/factories/make-user';
import { InMemoryUsersRepository } from '@test/identity/inMemory/repositories/in-memory-users-repository';
import { FetchUsersUseCase } from '@/modules/identity/domain/application/usecases/fetch-users';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

let inMemoryUsersRepository: InMemoryUsersRepository;
let sut: FetchUsersUseCase;

describe('Fetch Users', () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    sut = new FetchUsersUseCase(inMemoryUsersRepository);
  });

  it('should list active and inactive users ordered by name', async () => {
    inMemoryUsersRepository.items.push(
      makeUser({ name: 'Bruna', active: false }),
      makeUser({ name: 'Ana', active: true }),
      makeUser({ name: 'Carlos', active: true }),
    );

    const result = await sut.execute({ page: 1 });

    expect(result.isRight()).toBe(true);
    expect(result.value?.users.map((user) => user.name)).toEqual(['Ana', 'Bruna', 'Carlos']);
  });

  it('should paginate 20 users per page', async () => {
    for (let i = 1; i <= 22; i++) {
      inMemoryUsersRepository.items.push(makeUser({ name: `User ${String(i).padStart(2, '0')}` }));
    }

    const page1 = await sut.execute({ page: 1 });
    const page2 = await sut.execute({ page: 2 });

    expect(page1.value?.users).toHaveLength(20);
    expect(page2.value?.users.map((user) => user.name)).toEqual(['User 21', 'User 22']);
    expect(page2.value).toMatchObject({ page: 2, perPage: 20, total: 22, totalPages: 2 });
  });

  it('should search users by name or e-mail, ignoring case', async () => {
    inMemoryUsersRepository.items.push(
      makeUser({ name: 'Ana Souza', email: 'ana@empresa.com' }),
      makeUser({ name: 'Bruno Lima', email: 'bruno.SOUZA@empresa.com' }),
      makeUser({ name: 'Carlos Dias', email: 'carlos@empresa.com' }),
    );

    const result = await sut.execute({ page: 1, search: 'souza' });

    expect(result.value?.users.map((user) => user.name)).toEqual(['Ana Souza', 'Bruno Lima']);
  });

  it('should filter users by role and status', async () => {
    inMemoryUsersRepository.items.push(
      makeUser({ name: 'Ana', roles: Roles.ADMIN, active: true }),
      makeUser({ name: 'Bruna', roles: Roles.ADMIN, active: false }),
      makeUser({ name: 'Carlos', roles: Roles.EMPLOYEE, active: false }),
      makeUser({ name: 'Diego', roles: Roles.EMPLOYEE, active: true }),
    );

    const admins = await sut.execute({ page: 1, role: Roles.ADMIN });
    const inactive = await sut.execute({ page: 1, active: false });
    const activeEmployees = await sut.execute({ page: 1, role: Roles.EMPLOYEE, active: true });

    expect(admins.value?.users.map((user) => user.name)).toEqual(['Ana', 'Bruna']);
    expect(inactive.value?.users.map((user) => user.name)).toEqual(['Bruna', 'Carlos']);
    expect(activeEmployees.value?.users.map((user) => user.name)).toEqual(['Diego']);
    // O total conta só quem passa nos filtros
    expect(admins.value?.total).toBe(2);
    expect(activeEmployees.value?.total).toBe(1);
  });

  it('should return an empty list when there are no users', async () => {
    const result = await sut.execute({ page: 1 });

    expect(result.value?.users).toEqual([]);
    expect(result.value).toMatchObject({ total: 0, totalPages: 1 });
  });
});
