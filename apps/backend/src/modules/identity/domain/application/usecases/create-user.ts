import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { HashGenerator } from '@/modules/identity/domain/application/cryptography/hash-generator';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { UserAlreadyExistsError } from '@/modules/identity/domain/application/usecases/errors/user-already-exists-error';
import { Roles, User } from '@/modules/identity/domain/enterprise/entities/user';

interface CreateUserUseCaseRequest {
  name: string;
  email: string;
  password: string;
  roles: Roles;
  active?: boolean;
}

type CreateUserUseCaseResponse = Either<
  UserAlreadyExistsError,
  {
    user: User;
  }
>;

@injectable()
export class CreateUserUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private hashGenerator: HashGenerator,
  ) {}

  async execute({
    name,
    email,
    password,
    roles,
    active,
  }: CreateUserUseCaseRequest): Promise<CreateUserUseCaseResponse> {
    const userWithSameEmail = await this.usersRepository.findByEmail(email);

    if (userWithSameEmail) {
      return left(new UserAlreadyExistsError(email));
    }

    const hashedPassword = await this.hashGenerator.hash(password);

    const user = User.create({
      name,
      email,
      password: hashedPassword,
      roles,
      active: active ?? true,
    });

    await this.usersRepository.create(user);

    return right({
      user,
    });
  }
}
