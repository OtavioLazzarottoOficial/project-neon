/**
 * Valor aceito pelo `app.set("trust proxy", ...)` do Express.
 * - false: sem proxy, usa o IP da conexão (padrão);
 * - número: quantos proxies confiáveis existem na frente da API (ex.: 1);
 * - texto: IPs ou faixas confiáveis, ex.: "loopback, 10.0.0.0/8".
 */
export type TrustProxy = false | number | string;

export function parseTrustProxy(raw: string | undefined): TrustProxy {
  const value = raw?.trim() ?? '';

  if (value === '' || value === 'false' || value === '0') {
    return false;
  }

  if (value === 'true') {
    // "true" confia em qualquer X-Forwarded-For: qualquer cliente inventaria o
    // próprio IP e driblaria o limite de tentativas.
    throw new Error('use o número de proxies (ex.: 1) ou os IPs deles em vez de "true"');
  }

  if (/^\d+$/.test(value)) {
    return Number(value);
  }

  return value;
}
