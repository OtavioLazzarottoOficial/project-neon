import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';

interface ActivateUserUseCaseRequest {
  userId: string;
}

type ActivateUserUseCaseResponse = Either<ResourceNotFoundError, null>;

@injectable()
export class ActivateUserUseCase {
  constructor(private usersRepository: UsersRepository) {}

  async execute({ userId }: ActivateUserUseCaseRequest): Promise<ActivateUserUseCaseResponse> {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    if (user.active) {
      return right(null);
    }

    user.activate();

    await this.usersRepository.save(user);

    return right(null);
  }
}
