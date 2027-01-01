import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { User } from '@/modules/identity/domain/enterprise/entities/user';

interface GetUserByIdUseCaseRequest {
  id: string;
}

type GetUserByIdUseCaseResponse = Either<
  ResourceNotFoundError,
  {
    user: User;
  }
>;

@injectable()
export class GetUserByIdUseCase {
  constructor(private usersRepository: UsersRepository) {}

  async execute({ id }: GetUserByIdUseCaseRequest): Promise<GetUserByIdUseCaseResponse> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    return right({
      user,
    });
  }
}
