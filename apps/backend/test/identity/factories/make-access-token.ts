import { accessTokenPayload } from '@/modules/identity/domain/application/cryptography/access-token-payload';
import { User } from '@/modules/identity/domain/enterprise/entities/user';
import { JwtEncrypter } from '@/modules/identity/infra/cryptography/jwt-encrypter';

export function makeAccessToken(user: User) {
  return new JwtEncrypter().encrypt(accessTokenPayload(user));
}
