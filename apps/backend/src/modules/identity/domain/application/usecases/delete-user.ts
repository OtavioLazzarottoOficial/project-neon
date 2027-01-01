import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { OwnAccountDeletionError } from '@/modules/identity/domain/application/usecases/errors/own-account-deletion-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

interface DeleteUserUseCaseRequest {
  /** Id do usuário que está fazendo a exclusão (o ADMIN logado). */
  actorId: string;
  userId: string;
}

type DeleteUserUseCaseResponse = Either<
  ResourceNotFoundError | OwnAccountDeletionError | LastAdminError,
  null
>;

@injectable()
export class DeleteUserUseCase {
  constructor(private usersRepository: UsersRepository) {}

  async execute({ actorId, userId }: DeleteUserUseCaseRequest): Promise<DeleteUserUseCaseResponse> {
    if (actorId === userId) {
      return left(new OwnAccountDeletionError());
    }

    const user = await this.usersRepository.findById(userId);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    const isLastActiveAdmin =
      user.roles === Roles.ADMIN && user.active && (await this.usersRepository.countActiveAdmins()) <= 1;

    if (isLastActiveAdmin) {
      return left(new LastAdminError());
    }

    await this.usersRepository.delete(user);

    return right(null);
  }
}
