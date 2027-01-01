import { env } from "@/infra/config/env";
import { container } from "@/infra/container";
import { RedisService } from "@/infra/database/redis/redis.service";
import { createApp } from "@/infra/http/app";

const REDIS_CONNECT_TIMEOUT_MS = 10_000;

async function connectRedis(): Promise<void> {
  const redis = container.resolve(RedisService);

  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error(`sem resposta em ${REDIS_CONNECT_TIMEOUT_MS / 1000}s`)), REDIS_CONNECT_TIMEOUT_MS),
  );

  try {
    await Promise.race([redis.connect(), timeout]);
  } catch (error) {
    console.error(`Não foi possível conectar ao Redis em ${env.REDIS_URL}: ${(error as Error).message}`);
    console.error("Suba o Redis com: docker compose up -d redis");
    process.exit(1);
  }
}

export async function startServer(): Promise<void> {
  await connectRedis();

  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`Servidor rodando em http://localhost:${env.PORT} [${env.NODE_ENV}]`);
    console.log(`trust proxy: ${env.TRUST_PROXY === false ? "desligado" : env.TRUST_PROXY}`);
  });
}
