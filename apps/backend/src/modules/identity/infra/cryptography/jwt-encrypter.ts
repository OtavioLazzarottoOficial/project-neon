import jwt, { type SignOptions } from 'jsonwebtoken';
import { injectable } from 'tsyringe';
import { Encrypter } from '@/modules/identity/domain/application/cryptography/encrypter';
import { JWT_ALGORITHM, jwtPrivateKey } from '@/modules/identity/infra/auth/jwt-keys';
import { env } from '@/infra/config/env';

@injectable()
export class JwtEncrypter implements Encrypter {
  async encrypt(payload: Record<string, unknown>): Promise<string> {
    return jwt.sign(payload, jwtPrivateKey, {
      algorithm: JWT_ALGORITHM,
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    });
  }
}
