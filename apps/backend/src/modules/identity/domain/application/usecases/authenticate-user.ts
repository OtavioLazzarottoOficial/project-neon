import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { HashComparer } from '@/modules/identity/domain/application/cryptography/hash-comparer';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { Session, SessionIssuer } from '@/modules/identity/domain/application/services/session-issuer';
import { WrongCredentialsError } from '@/modules/identity/domain/application/usecases/errors/wrong-credentials-error';

interface AuthenticateUserUseCaseRequest {
  email: string;
  password: string;
}

type AuthenticateUserUseCaseResponse = Either<
  WrongCredentialsError,
  Session
>;

@injectable()
export class AuthenticateUserUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private hashComparer: HashComparer,
    private sessionIssuer: SessionIssuer,
  ) {}

  async execute({
    email,
    password,
  }: AuthenticateUserUseCaseRequest): Promise<AuthenticateUserUseCaseResponse> {
    const user = await this.usersRepository.findByEmail(email);

    if (!user || !user.active) {
      return left(new WrongCredentialsError());
    }

    const isPasswordValid = await this.hashComparer.compare(password, user.password);

    if (!isPasswordValid) {
      return left(new WrongCredentialsError());
    }

    return right(await this.sessionIssuer.issue(user));
  }
}
