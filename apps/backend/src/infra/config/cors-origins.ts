/**
 * Origens (sites) que podem chamar a API pelo navegador, separadas por vírgula,
 * ex.: "https://nexo.vercel.app, https://nexo.com.br". Vazio = nenhuma (em
 * desenvolvimento o proxy do Vite deixa tudo na mesma origem e não precisa de CORS).
 */
export function parseCorsOrigins(raw: string | undefined): string[] {
  const origins = (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  for (const origin of origins) {
    if (origin === '*') {
      throw new Error('liste as origens (ex.: https://nexo.vercel.app) em vez de "*"');
    }

    let url: URL;
    try {
      url = new URL(origin);
    } catch {
      throw new Error(`origem inválida: "${origin}"`);
    }

    // O navegador manda só protocolo, domínio e porta, sem barra no fim nem caminho
    if (url.origin !== origin) {
      throw new Error(`use só a origem, sem caminho nem barra no fim: "${url.origin}"`);
    }
  }

  return origins;
}
