import type { RequestHandler } from "express";

const ALLOWED_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const ALLOWED_HEADERS = "Authorization, Content-Type";
/** Quanto tempo o navegador guarda a resposta do preflight (OPTIONS), em segundos. */
const PREFLIGHT_MAX_AGE = "600";

/**
 * CORS para o frontend publicado em outro domínio (ex.: Vercel chamando a API no Render).
 * Só as origens da lista recebem os cabeçalhos; as outras são barradas pelo navegador.
 * Os tokens vão no cabeçalho Authorization, sem cookies, então não há Allow-Credentials.
 */
export function cors(allowedOrigins: readonly string[]): RequestHandler {
  const allowed = new Set(allowedOrigins);

  return (req, res, next) => {
    const origin = req.headers.origin;

    if (allowed.size > 0) {
      // A resposta muda conforme a origem: caches não devem misturar
      res.vary("Origin");
    }

    if (!origin || !allowed.has(origin)) {
      next();
      return;
    }

    res.setHeader("Access-Control-Allow-Origin", origin);

    if (req.method === "OPTIONS") {
      res.setHeader("Access-Control-Allow-Methods", ALLOWED_METHODS);
      res.setHeader("Access-Control-Allow-Headers", ALLOWED_HEADERS);
      res.setHeader("Access-Control-Max-Age", PREFLIGHT_MAX_AGE);
      res.status(204).end();
      return;
    }

    next();
  };
}
