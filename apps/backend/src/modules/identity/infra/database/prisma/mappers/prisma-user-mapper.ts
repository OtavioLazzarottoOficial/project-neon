import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Roles, User } from '@/modules/identity/domain/enterprise/entities/user';
import { Prisma, User as PrismaUser, Role } from '@/generated/prisma/client';

export class PrismaUserMapper {
  static toDomain(raw: PrismaUser) {
    let domainRole: Roles;
    if (raw.roles === Role.ADMIN) {
      domainRole = Roles.ADMIN;
    } else {
      domainRole = Roles.EMPLOYEE;
    }

    return User.create(
      {
        name: raw.name,
        email: raw.email,
        password: raw.password,
        active: raw.active,
        roles: domainRole,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
        tokenVersion: raw.tokenVersion,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(user: User): Prisma.UserUncheckedCreateInput {
    let prismaRole: Role;
    if (user.roles === Roles.ADMIN) {
      prismaRole = Role.ADMIN;
    } else {
      prismaRole = Role.EMPLOYEE;
    }

    return {
      id: user.id.toString(),
      name: user.name,
      email: user.email,
      password: user.password,
      active: user.active,
      roles: prismaRole,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      tokenVersion: user.tokenVersion,
    };
  }
}
