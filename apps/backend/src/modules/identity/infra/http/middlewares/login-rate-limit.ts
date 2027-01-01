import { createLimiterFactory, MINUTE, perEmail } from '@/infra/http/middlewares/rate-limit';
import { RateLimitStoreFactory } from '@/infra/http/middlewares/rate-limit-store-factory';

/**
 * Limites do POST /sessions. Só as tentativas que falham contam
 * (skipSuccessfulRequests): quem acerta a senha não gasta tentativas.
 */
export const LOGIN_LIMITS = {
  /** Erros de login por e-mail: contra adivinhar a senha de uma conta. */
  perEmail: { limit: 5, windowMs: 15 * MINUTE },
  /** Erros de login por IP: contra testar muitas contas a partir do mesmo IP. */
  perIp: { limit: 20, windowMs: 15 * MINUTE },
} as const;

export function createLoginRateLimits(stores: RateLimitStoreFactory) {
  const createLimiter = createLimiterFactory(stores, 'Muitas tentativas de login. Tente novamente mais tarde.');

  return {
    perIp: createLimiter('login-per-ip', { ...LOGIN_LIMITS.perIp, skipSuccessfulRequests: true }),
    perEmail: createLimiter('login-per-email', {
      ...LOGIN_LIMITS.perEmail,
      ...perEmail(),
      skipSuccessfulRequests: true,
    }),
  };
}
