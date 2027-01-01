import { User } from '@/modules/identity/domain/enterprise/entities/user';

/** Conteúdo do token de acesso. `ver` precisa bater com user.tokenVersion. */
export function accessTokenPayload(user: User) {
  return {
    sub: user.id.toString(),
    role: user.roles,
    ver: user.tokenVersion,
  };
}
