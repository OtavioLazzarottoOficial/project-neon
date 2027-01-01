import { createHash, randomBytes } from 'node:crypto';

/** Gera um token aleatório de 256 bits, em hexadecimal. */
export function generateOpaqueToken() {
  return randomBytes(32).toString('hex');
}

/**
 * Hash SHA-256 do token. Diferente da senha, o token já é aleatório e longo,
 * então um hash rápido é suficiente e permite buscar pelo hash no banco.
 */
export function hashOpaqueToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
