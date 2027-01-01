import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { PrismaUsersRepository } from '@/modules/identity/infra/database/prisma/repositories/prisma-users-repository';

let prisma: PrismaService;
let teardown: () => Promise<void>;
let sut: PrismaUsersRepository;

describe('Prisma Users Repository (e2e)', () => {
  beforeAll(async () => {
    ({ prisma, teardown } = await setupE2E());
    sut = new PrismaUsersRepository(prisma);
  });

  afterAll(async () => {
    await teardown();
  });

  it('should persist a user on create', async () => {
    const user = makeUser({ roles: Roles.ADMIN });

    await sut.create(user);

    const row = await prisma.user.findUnique({ where: { id: user.id.toString() } });
    expect(row).toMatchObject({
      name: user.name,
      email: user.email,
      password: user.password,
      active: user.active,
      roles: 'ADMIN',
    });
  });

  it('should find a user by email', async () => {
    const user = makeUser();
    await sut.create(user);

    const found = await sut.findByEmail(user.email);

    expect(found).not.toBeNull();
    expect(found!.equals(user)).toBe(true);
    expect(found!.roles).toBe(Roles.EMPLOYEE);
  });

  it('should find a user by id', async () => {
    const user = makeUser();
    await sut.create(user);

    const found = await sut.findById(user.id.toString());

    expect(found?.email).toBe(user.email);
  });

  it('should return null when the user does not exist', async () => {
    expect(await sut.findByEmail('missing@example.com')).toBeNull();
    expect(await sut.findById('00000000-0000-0000-0000-000000000000')).toBeNull();
  });

  it('should update a user on save', async () => {
    const user = makeUser({ active: false, roles: Roles.EMPLOYEE });
    await sut.create(user);

    user.activate();
    user.changeRole(Roles.ADMIN);
    await sut.save(user);

    const found = await sut.findById(user.id.toString());
    expect(found?.active).toBe(true);
    expect(found?.roles).toBe(Roles.ADMIN);
    expect(found?.updatedAt).toBeInstanceOf(Date);
  });

  it('should not allow two users with the same email', async () => {
    const user = makeUser();
    await sut.create(user);

    await expect(sut.create(makeUser({ email: user.email }))).rejects.toThrow();
  });
});
