import type { Request, RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { RateLimitStoreFactory } from '@/infra/http/middlewares/rate-limit-store-factory';

export const MINUTE = 60 * 1000;

export type LimiterOptions = Parameters<typeof rateLimit>[0];

/** E-mail do corpo, normalizado (sem espaços, minúsculo), ou null se não veio. */
export function emailFromBody(req: Request): string | null {
  const email = (req.body as { email?: unknown } | undefined)?.email;
  return typeof email === 'string' && email.trim() !== '' ? email.trim().toLowerCase() : null;
}

/** Opções para contar por e-mail em vez de por IP. */
export function perEmail(): LimiterOptions {
  return {
    keyGenerator: (req) => `email:${emailFromBody(req)}`,
    // Sem e-mail no corpo, deixa a validação do controller responder 400
    skip: (req) => emailFromBody(req) === null,
  };
}

/**
 * Cria limitadores com os contadores no Redis: eles sobrevivem a um restart
 * da API e são compartilhados entre instâncias.
 */
export function createLimiterFactory(stores: RateLimitStoreFactory, tooManyRequestsMessage: string) {
  return (name: string, options: LimiterOptions): RequestHandler =>
    rateLimit({
      standardHeaders: 'draft-8', // cabeçalhos RateLimit-* e Retry-After
      legacyHeaders: false,
      message: { message: tooManyRequestsMessage },
      store: stores.create(name),
      // Se o Redis cair, a rota continua funcionando, só que sem limite
      passOnStoreError: true,
      ...options,
    });
}
