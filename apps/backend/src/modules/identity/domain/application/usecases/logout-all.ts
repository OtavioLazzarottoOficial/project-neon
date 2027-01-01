import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';

interface LogoutAllUseCaseRequest {
  /** Id do usuário logado: só é possível encerrar as próprias sessões. */
  userId: string;
}

type LogoutAllUseCaseResponse = Either<ResourceNotFoundError, null>;

@injectable()
export class LogoutAllUseCase {
  constructor(private usersRepository: UsersRepository) {}

  async execute({ userId }: LogoutAllUseCaseRequest): Promise<LogoutAllUseCaseResponse> {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    // Aumenta o tokenVersion: todos os tokens emitidos até agora deixam de valer
    user.revokeTokens();

    await this.usersRepository.save(user);

    return right(null);
  }
}
