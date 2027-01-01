import { createClient } from 'redis';
import { env } from '@/infra/config/env';

export class RedisService {
  public readonly client;

  constructor(url: string = env.REDIS_URL) {
    this.client = createClient({
      url,
      // Sem conexão, os comandos falham na hora em vez de ficar esperando numa fila.
      // Assim uma queda do Redis não trava as requisições.
      disableOfflineQueue: true,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: (retries) => Math.min(retries * 200, 5000),
      },
    });

    // Sem esse listener, um erro de conexão derrubaria o processo
    this.client.on('error', (error: Error) => {
      console.error(`[redis] ${error.message}`);
    });
  }

  async connect(): Promise<void> {
    if (!this.client.isOpen) {
      await this.client.connect();
    }
  }

  async disconnect(): Promise<void> {
    if (this.client.isOpen) {
      await this.client.close();
    }
  }

  /** Apaga as chaves que começam com o prefixo (usado na limpeza dos testes). */
  async deleteByPrefix(prefix: string): Promise<void> {
    for await (const keys of this.client.scanIterator({ MATCH: `${prefix}*`, COUNT: 100 })) {
      if (keys.length > 0) {
        await this.client.del(keys);
      }
    }
  }
}
