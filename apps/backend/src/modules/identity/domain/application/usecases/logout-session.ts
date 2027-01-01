import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { hashOpaqueToken } from '@/modules/identity/domain/application/cryptography/opaque-token';
import { RefreshTokensRepository } from '@/modules/identity/domain/application/repositories/refresh-tokens-repository';

interface LogoutSessionUseCaseRequest {
  refreshToken: string;
}

type LogoutSessionUseCaseResponse = Either<null, null>;

/** Encerra só a sessão deste refresh token (o dispositivo atual). */
@injectable()
export class LogoutSessionUseCase {
  constructor(private refreshTokensRepository: RefreshTokensRepository) {}

  /**
   * Sempre dá certo: sair de uma sessão que já não existe não é erro, e assim
   * o cliente pode repetir o logout sem problema.
   */
  async execute({ refreshToken }: LogoutSessionUseCaseRequest): Promise<LogoutSessionUseCaseResponse> {
    // Apaga em vez de marcar como usado: um token "usado" que aparecesse de novo
    // seria tratado como roubo e derrubaria todas as sessões do usuário
    await this.refreshTokensRepository.deleteByTokenHash(hashOpaqueToken(refreshToken));

    return right(null);
  }
}
