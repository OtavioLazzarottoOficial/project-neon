/**
 * Variáveis de ambiente do frontend (as do Vite começam com VITE_).
 * Em desenvolvimento, /api passa pelo proxy do Vite até o backend
 * (ver vite.config.ts). Em produção, defina VITE_API_URL.
 */
export const env = {
  API_URL: import.meta.env.VITE_API_URL ?? '/api',
}
