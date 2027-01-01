import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { hashOpaqueToken } from '@/modules/identity/domain/application/cryptography/opaque-token';
import { RefreshTokensRepository } from '@/modules/identity/domain/application/repositories/refresh-tokens-repository';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { Session, SessionIssuer } from '@/modules/identity/domain/application/services/session-issuer';
import { InvalidRefreshTokenError } from '@/modules/identity/domain/application/usecases/errors/invalid-refresh-token-error';

interface RefreshSessionUseCaseRequest {
  refreshToken: string;
}

type RefreshSessionUseCaseResponse = Either<InvalidRefreshTokenError, Session>;

@injectable()
export class RefreshSessionUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private refreshTokensRepository: RefreshTokensRepository,
    private sessionIssuer: SessionIssuer,
  ) {}

  async execute({ refreshToken }: RefreshSessionUseCaseRequest): Promise<RefreshSessionUseCaseResponse> {
    const stored = await this.refreshTokensRepository.findByTokenHash(hashOpaqueToken(refreshToken));

    if (!stored) {
      return left(new InvalidRefreshTokenError());
    }

    const user = await this.usersRepository.findById(stored.userId.toString());

    if (!user) {
      return left(new InvalidRefreshTokenError());
    }

    // Reuso: um token já trocado apareceu de novo. Ou o cliente vazou o token,
    // ou alguém o roubou. Por segurança, encerra todas as sessões do usuário.
    const wasConsumed = !stored.isUsed() && (await this.refreshTokensRepository.markAsUsed(stored.id.toString(), new Date()));

    if (!wasConsumed) {
      user.revokeTokens();
      await this.usersRepository.save(user);
      await this.refreshTokensRepository.deleteManyByUserId(user.id.toString());
      return left(new InvalidRefreshTokenError());
    }

    if (stored.isExpired() || !user.active || stored.tokenVersion !== user.tokenVersion) {
      return left(new InvalidRefreshTokenError());
    }

    // Rotação: cada refresh devolve um par novo, e o refresh token usado não vale mais
    const session = await this.sessionIssuer.issue(user);

    return right(session);
  }
}
