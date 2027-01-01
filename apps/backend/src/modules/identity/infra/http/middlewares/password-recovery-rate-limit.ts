import { createLimiterFactory, MINUTE, perEmail } from '@/infra/http/middlewares/rate-limit';
import { RateLimitStoreFactory } from '@/infra/http/middlewares/rate-limit-store-factory';

/** Limites das rotas de recuperação de senha. */
export const PASSWORD_RECOVERY_LIMITS = {
  /** POST /password/forgot: pedidos por IP, contra abuso em massa. */
  forgotPerIp: { limit: 10, windowMs: 15 * MINUTE },
  /** POST /password/forgot: pedidos por e-mail, contra encher a caixa de uma pessoa. */
  forgotPerEmail: { limit: 3, windowMs: 60 * MINUTE },
  /** POST /password/reset: tentativas de troca por IP, contra força bruta no código. */
  resetPerIp: { limit: 10, windowMs: 15 * MINUTE },
} as const;

export function createPasswordRecoveryRateLimits(stores: RateLimitStoreFactory) {
  const createLimiter = createLimiterFactory(
    stores,
    'Muitas tentativas de recuperação de senha. Tente novamente mais tarde.',
  );

  return {
    forgotPerIp: createLimiter('forgot-per-ip', PASSWORD_RECOVERY_LIMITS.forgotPerIp),
    // Conta pelo e-mail pedido, exista ou não a conta: a resposta é igual nos dois casos
    forgotPerEmail: createLimiter('forgot-per-email', { ...PASSWORD_RECOVERY_LIMITS.forgotPerEmail, ...perEmail() }),
    resetPerIp: createLimiter('reset-per-ip', PASSWORD_RECOVERY_LIMITS.resetPerIp),
  };
}
