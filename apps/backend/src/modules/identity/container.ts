import type { DependencyContainer } from 'tsyringe';
import { token } from '@/infra/container/token';
import { Encrypter } from '@/modules/identity/domain/application/cryptography/encrypter';
import { HashComparer } from '@/modules/identity/domain/application/cryptography/hash-comparer';
import { HashGenerator } from '@/modules/identity/domain/application/cryptography/hash-generator';
import { PasswordResetMailer } from '@/modules/identity/domain/application/mail/password-reset-mailer';
import { PasswordResetTokensRepository } from '@/modules/identity/domain/application/repositories/password-reset-tokens-repository';
import { RefreshTokensRepository } from '@/modules/identity/domain/application/repositories/refresh-tokens-repository';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { BcryptHasher } from '@/modules/identity/infra/cryptography/bcrypt-hasher';
import { JwtEncrypter } from '@/modules/identity/infra/cryptography/jwt-encrypter';
import { PrismaPasswordResetTokensRepository } from '@/modules/identity/infra/database/prisma/repositories/prisma-password-reset-tokens-repository';
import { PrismaRefreshTokensRepository } from '@/modules/identity/infra/database/prisma/repositories/prisma-refresh-tokens-repository';
import { PrismaUsersRepository } from '@/modules/identity/infra/database/prisma/repositories/prisma-users-repository';
import { NodemailerPasswordResetMailer } from '@/modules/identity/infra/mail/nodemailer-password-reset-mailer';

export function registerIdentityModule(container: DependencyContainer) {
  // Repositórios
  container.registerSingleton(token(UsersRepository), PrismaUsersRepository);
  container.registerSingleton(token(PasswordResetTokensRepository), PrismaPasswordResetTokensRepository);
  container.registerSingleton(token(RefreshTokensRepository), PrismaRefreshTokensRepository);

  // Criptografia
  container.registerSingleton(token(HashGenerator), BcryptHasher);
  container.registerSingleton(token(HashComparer), BcryptHasher);
  container.registerSingleton(token(Encrypter), JwtEncrypter);

  // E-mail
  container.registerSingleton(token(PasswordResetMailer), NodemailerPasswordResetMailer);
}
