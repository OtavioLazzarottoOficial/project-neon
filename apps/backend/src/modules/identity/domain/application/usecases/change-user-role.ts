import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { OwnAccountChangeError } from '@/modules/identity/domain/application/usecases/errors/own-account-change-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

interface ChangeUserRoleUseCaseRequest {
  /** Id do usuário que está fazendo a alteração (o ADMIN logado). */
  actorId: string;
  userId: string;
  role: Roles;
}

type ChangeUserRoleUseCaseResponse = Either<
  ResourceNotFoundError | OwnAccountChangeError | LastAdminError,
  null
>;

@injectable()
export class ChangeUserRoleUseCase {
  constructor(private usersRepository: UsersRepository) {}

  async execute({ actorId, userId, role }: ChangeUserRoleUseCaseRequest): Promise<ChangeUserRoleUseCaseResponse> {
    if (actorId === userId) {
      return left(new OwnAccountChangeError());
    }

    const user = await this.usersRepository.findById(userId);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    if (user.roles === role) {
      return right(null);
    }

    const isLastActiveAdmin =
      user.roles === Roles.ADMIN && user.active && (await this.usersRepository.countActiveAdmins()) <= 1;

    if (isLastActiveAdmin) {
      return left(new LastAdminError());
    }

    user.changeRole(role);

    await this.usersRepository.save(user);

    return right(null);
  }
}
