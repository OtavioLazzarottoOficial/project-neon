import {
  FindManyUsersParams,
  FindManyUsersResult,
  USERS_PER_PAGE,
  UsersRepository,
} from '@/modules/identity/domain/application/repositories/users-repository';
import { Prisma } from '@/generated/prisma/client';
import { User } from '@/modules/identity/domain/enterprise/entities/user';
import { injectable } from 'tsyringe';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaUsersRepository implements UsersRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? PrismaUserMapper.toDomain(user) : null;
  }

  async findMany({ page, search, role, active }: FindManyUsersParams): Promise<FindManyUsersResult> {
    const where: Prisma.UserWhereInput = {
      // undefined no Prisma significa "sem filtro"
      roles: role,
      active,
      OR: search
        ? [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ]
        : undefined,
    };

    // As duas consultas na mesma transação: a página e o total batem entre si
    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        take: USERS_PER_PAGE,
        skip: (page - 1) * USERS_PER_PAGE,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { users: users.map(PrismaUserMapper.toDomain), total };
  }

  async countActiveAdmins(): Promise<number> {
    return this.prisma.user.count({ where: { roles: 'ADMIN', active: true } });
  }

  async save(user: User): Promise<void> {
    await this.prisma.user.update({
      where: { id: user.id.toString() },
      data: PrismaUserMapper.toPrisma(user),
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user) {
      return null;
    }

    return PrismaUserMapper.toDomain(user);
  }

  async create(user: User): Promise<void> {
    const data = PrismaUserMapper.toPrisma(user);

    await this.prisma.user.create({
      data,
    });
  }

  async delete(user: User): Promise<void> {
    await this.prisma.user.delete({
      where: { id: user.id.toString() },
    });
  }
}
