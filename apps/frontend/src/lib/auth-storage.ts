const ACCESS_TOKEN_KEY = 'project.access_token'
const REFRESH_TOKEN_KEY = 'project.refresh_token'

export interface Tokens {
  accessToken: string
  refreshToken: string
}

/**
 * Onde a sessão está: "Mantenha-me conectado" guarda no localStorage (fica depois de fechar o navegador);
 * sem ele, no sessionStorage (some ao fechar). A renovação do token continua no mesmo lugar.
 */
function currentStorage(): Storage {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY) !== null ? sessionStorage : localStorage
}

/** Guarda os tokens da sessão no navegador. */
export const authStorage = {
  getAccessToken: () => currentStorage().getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => currentStorage().getItem(REFRESH_TOKEN_KEY),

  /** `remember`: só no login. Sem ele (renovação do token), mantém onde a sessão já está. */
  setTokens({ accessToken, refreshToken }: Tokens, options?: { remember: boolean }) {
    let storage = currentStorage()
    if (options) {
      authStorage.clear()
      storage = options.remember ? localStorage : sessionStorage
    }
    storage.setItem(ACCESS_TOKEN_KEY, accessToken)
    storage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  },

  clear() {
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem(ACCESS_TOKEN_KEY)
      storage.removeItem(REFRESH_TOKEN_KEY)
    }
  },

  /** Tem sessão enquanto houver refresh token: o access token é renovado sozinho. */
  isAuthenticated: () => authStorage.getRefreshToken() !== null,
}

export type AuthStorage = typeof authStorage
