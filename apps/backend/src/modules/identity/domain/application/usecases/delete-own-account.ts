import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { HashComparer } from '@/modules/identity/domain/application/cryptography/hash-comparer';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { InvalidCurrentPasswordError } from '@/modules/identity/domain/application/usecases/errors/invalid-current-password-error';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

interface DeleteOwnAccountUseCaseRequest {
  /** Id do usuário logado: só é possível excluir a própria conta. */
  userId: string;
  /** Senha atual, para confirmar a exclusão. */
  password: string;
}

type DeleteOwnAccountUseCaseResponse = Either<
  ResourceNotFoundError | InvalidCurrentPasswordError | LastAdminError,
  null
>;

@injectable()
export class DeleteOwnAccountUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private hashComparer: HashComparer,
  ) {}

  async execute({ userId, password }: DeleteOwnAccountUseCaseRequest): Promise<DeleteOwnAccountUseCaseResponse> {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    const isPasswordValid = await this.hashComparer.compare(password, user.password);

    if (!isPasswordValid) {
      return left(new InvalidCurrentPasswordError());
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
