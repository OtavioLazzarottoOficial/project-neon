import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { HashComparer } from '@/modules/identity/domain/application/cryptography/hash-comparer';
import { HashGenerator } from '@/modules/identity/domain/application/cryptography/hash-generator';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { Session, SessionIssuer } from '@/modules/identity/domain/application/services/session-issuer';
import { InvalidCurrentPasswordError } from '@/modules/identity/domain/application/usecases/errors/invalid-current-password-error';

interface ChangeOwnPasswordUseCaseRequest {
  /** Id do usuário logado: só é possível alterar a própria senha. */
  userId: string;
  currentPassword: string;
  newPassword: string;
}

type ChangeOwnPasswordUseCaseResponse = Either<
  ResourceNotFoundError | InvalidCurrentPasswordError,
  /** Sessão nova para quem trocou a senha: as anteriores deixam de valer. */
  Session
>;

@injectable()
export class ChangeOwnPasswordUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private hashComparer: HashComparer,
    private hashGenerator: HashGenerator,
    private sessionIssuer: SessionIssuer,
  ) {}

  async execute({
    userId,
    currentPassword,
    newPassword,
  }: ChangeOwnPasswordUseCaseRequest): Promise<ChangeOwnPasswordUseCaseResponse> {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      return left(new ResourceNotFoundError());
    }

    const isCurrentPasswordValid = await this.hashComparer.compare(currentPassword, user.password);

    if (!isCurrentPasswordValid) {
      return left(new InvalidCurrentPasswordError());
    }

    // O setter também aumenta o tokenVersion, invalidando os tokens antigos
    user.password = await this.hashGenerator.hash(newPassword);

    await this.usersRepository.save(user);

    // Quem trocou a senha continua logado, com uma sessão da versão nova
    return right(await this.sessionIssuer.issue(user));
  }
}
