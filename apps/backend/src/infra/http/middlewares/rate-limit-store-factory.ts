import { RedisStore } from 'rate-limit-redis';
import { inject, injectable } from 'tsyringe';
import { RedisService } from '@/infra/database/redis/redis.service';

export const RATE_LIMIT_KEY_PREFIX = 'rate-limit:';

/** Cria os stores do express-rate-limit, com os contadores guardados no Redis. */
@injectable()
export class RateLimitStoreFactory {
  constructor(
    @inject(RedisService) private redis: RedisService,
    private keyPrefix: string = RATE_LIMIT_KEY_PREFIX,
  ) {}

  /** Cada limitador tem o próprio prefixo, ex.: rate-limit:forgot-per-email:<chave> */
  create(name: string) {
    return new RedisStore({
      sendCommand: (...args: string[]) => this.redis.client.sendCommand(args),
      prefix: `${this.keyPrefix}${name}:`,
    });
  }
}
