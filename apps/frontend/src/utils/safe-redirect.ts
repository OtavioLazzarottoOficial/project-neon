/** Só aceita caminhos internos (ex.: /users), nunca outro site (//evil.com, https://...). */
export function safeRedirect(path: string | undefined, fallback = '/') {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return fallback
  }
  return path
}
