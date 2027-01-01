import { injectable } from 'tsyringe';
import { accessTokenPayload } from '@/modules/identity/domain/application/cryptography/access-token-payload';
import { Encrypter } from '@/modules/identity/domain/application/cryptography/encrypter';
import { generateOpaqueToken, hashOpaqueToken } from '@/modules/identity/domain/application/cryptography/opaque-token';
import { RefreshTokensRepository } from '@/modules/identity/domain/application/repositories/refresh-tokens-repository';
import { RefreshToken } from '@/modules/identity/domain/enterprise/entities/refresh-token';
import { User } from '@/modules/identity/domain/enterprise/entities/user';

/** Validade do refresh token. */
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface Session {
  accessToken: string;
  refreshToken: string;
}

/** Emite o par access token (JWT curto) + refresh token (opaco, longo). */
@injectable()
export class SessionIssuer {
  constructor(
    private encrypter: Encrypter,
    private refreshTokensRepository: RefreshTokensRepository,
  ) {}

  async issue(user: User): Promise<Session> {
    const now = new Date();
    await this.refreshTokensRepository.deleteExpiredByUserId(user.id.toString(), now);

    const refreshToken = generateOpaqueToken();

    await this.refreshTokensRepository.create(
      RefreshToken.create({
        userId: user.id,
        tokenHash: hashOpaqueToken(refreshToken),
        tokenVersion: user.tokenVersion,
        expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
      }),
    );

    const accessToken = await this.encrypter.encrypt(accessTokenPayload(user));

    return { accessToken, refreshToken };
  }
}
