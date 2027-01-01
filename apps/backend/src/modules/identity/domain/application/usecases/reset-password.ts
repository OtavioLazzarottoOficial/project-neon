import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { HashGenerator } from '@/modules/identity/domain/application/cryptography/hash-generator';
import { hashPasswordResetToken } from '@/modules/identity/domain/application/cryptography/password-reset-token';
import { PasswordResetTokensRepository } from '@/modules/identity/domain/application/repositories/password-reset-tokens-repository';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { InvalidPasswordResetTokenError } from '@/modules/identity/domain/application/usecases/errors/invalid-password-reset-token-error';

interface ResetPasswordUseCaseRequest {
  token: string;
  newPassword: string;
}

type ResetPasswordUseCaseResponse = Either<InvalidPasswordResetTokenError, null>;

@injectable()
export class ResetPasswordUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private passwordResetTokensRepository: PasswordResetTokensRepository,
    private hashGenerator: HashGenerator,
  ) {}

  async execute({ token, newPassword }: ResetPasswordUseCaseRequest): Promise<ResetPasswordUseCaseResponse> {
    const resetToken = await this.passwordResetTokensRepository.findByTokenHash(hashPasswordResetToken(token));

    if (!resetToken || resetToken.isExpired()) {
      return left(new InvalidPasswordResetTokenError());
    }

    const user = await this.usersRepository.findById(resetToken.userId.toString());

    if (!user || !user.active) {
      return left(new InvalidPasswordResetTokenError());
    }

    // O setter também aumenta o tokenVersion: as sessões abertas são encerradas
    user.password = await this.hashGenerator.hash(newPassword);

    await this.usersRepository.save(user);

    // O token é de uso único: apaga este e qualquer outro pendente do usuário
    await this.passwordResetTokensRepository.deleteManyByUserId(user.id.toString());

    return right(null);
  }
}
