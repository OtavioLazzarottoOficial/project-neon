import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { UserAlreadyExistsError } from '@/modules/identity/domain/application/usecases/errors/user-already-exists-error';
import { User } from '@/modules/identity/domain/enterprise/entities/user';

interface EditUserUseCaseRequest {
  userId: string;
  name: string;
  email: string;
}

type EditUserUseCaseResponse = Either<
  ResourceNotFoundError | UserAlreadyExistsError,
  {
    user: User;
  }
>;

@injectable()
export class EditUserUseCase {
  constructor(private usersRepository: UsersRepository) {}

  async execute({ userId, name, email }: EditUserUseCaseRequest): Promise<EditUserUseCaseResponse> {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    const userWithSameEmail = await this.usersRepository.findByEmail(email);

    if (userWithSameEmail && userWithSameEmail.id.toString() !== userId) {
      return left(new UserAlreadyExistsError(email));
    }

    user.name = name;
    user.email = email;

    await this.usersRepository.save(user);

    return right({
      user,
    });
  }
}
