import express, { type Express } from "express";
import { env } from "@/infra/config/env";
import type { TrustProxy } from "@/infra/config/trust-proxy";
import { cors } from "@/infra/http/middlewares/cors";
import { createRoutes } from "@/infra/http/routes";

interface CreateAppOptions {
  /** Padrão: TRUST_PROXY do .env. */
  trustProxy?: TrustProxy;
  /** Padrão: CORS_ORIGIN do .env. */
  corsOrigins?: readonly string[];
}

export function createApp({ trustProxy = env.TRUST_PROXY, corsOrigins = env.CORS_ORIGIN }: CreateAppOptions = {}): Express {
  const app = express();

  // Atrás de um proxy, req.ip passa a ser o IP do cliente (X-Forwarded-For),
  // e não o do proxy. O limite de tentativas por IP depende disso.
  app.set("trust proxy", trustProxy);

  // Antes de tudo: o preflight (OPTIONS) do navegador não passa pelas rotas
  app.use(cors(corsOrigins));
  app.use(express.json());
  app.use(createRoutes());

  return app;
}
