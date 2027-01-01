import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
} from '@/modules/identity/domain/application/cryptography/password-reset-token';
import { PasswordResetMailer } from '@/modules/identity/domain/application/mail/password-reset-mailer';
import { PasswordResetTokensRepository } from '@/modules/identity/domain/application/repositories/password-reset-tokens-repository';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { PasswordResetToken } from '@/modules/identity/domain/enterprise/entities/password-reset-token';

/** Validade do link de recuperação. */
export const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

interface RequestPasswordResetUseCaseRequest {
  email: string;
}

type RequestPasswordResetUseCaseResponse = Either<null, null>;

@injectable()
export class RequestPasswordResetUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private passwordResetTokensRepository: PasswordResetTokensRepository,
    private passwordResetMailer: PasswordResetMailer,
  ) {}

  /**
   * Sempre responde com sucesso, exista ou não o e-mail, para não revelar
   * quais e-mails têm conta no sistema.
   */
  async execute({ email }: RequestPasswordResetUseCaseRequest): Promise<RequestPasswordResetUseCaseResponse> {
    const user = await this.usersRepository.findByEmail(email);

    // Usuário inativo não consegue fazer login, então não adianta redefinir a senha
    if (!user || !user.active) {
      return right(null);
    }

    // Um pedido novo invalida os links enviados antes
    await this.passwordResetTokensRepository.deleteManyByUserId(user.id.toString());

    const token = generatePasswordResetToken();
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS);

    await this.passwordResetTokensRepository.create(
      PasswordResetToken.create({
        userId: user.id,
        tokenHash: hashPasswordResetToken(token),
        expiresAt,
      }),
    );

    await this.passwordResetMailer.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      token,
      expiresAt,
    });

    return right(null);
  }
}
