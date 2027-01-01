import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { z } from 'zod'
import { env } from '@/config/env'
import { authStorage, type Tokens } from '@/lib/auth-storage'

/** Cliente HTTP do backend, com o token de acesso e o refresh automáticos. */
export const api = axios.create({
  baseURL: env.API_URL,
})

const sessionResponseSchema = z
  .object({ access_token: z.string(), refresh_token: z.string() })
  .transform((data): Tokens => ({ accessToken: data.access_token, refreshToken: data.refresh_token }))

export function parseSessionResponse(data: unknown): Tokens {
  return sessionResponseSchema.parse(data)
}

/** Mensagem de erro do backend ({ message }) ou uma genérica. */
export function getApiErrorMessage(error: unknown, fallback = 'Algo deu errado. Tente novamente.') {
  if (error instanceof AxiosError) {
    if (!error.response) return 'Não foi possível falar com o servidor.'
    const message = (error.response.data as { message?: unknown } | undefined)?.message
    if (typeof message === 'string') return message
  }
  return fallback
}

/** Chamado quando a sessão acaba de vez (refresh recusado). */
let onSessionExpired: () => void = () => {}
export function setOnSessionExpired(handler: () => void) {
  onSessionExpired = handler
}

api.interceptors.request.use((config) => {
  const accessToken = authStorage.getAccessToken()
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// Várias requisições podem receber 401 ao mesmo tempo: todas esperam o mesmo
// refresh. Cada refresh token só pode ser usado uma vez, e reusar um token
// encerra todas as sessões do usuário no backend.
let refreshing: Promise<Tokens> | null = null

function refreshTokens(): Promise<Tokens> {
  refreshing ??= (async () => {
    const refreshToken = authStorage.getRefreshToken()
    if (!refreshToken) throw new Error('Sem refresh token')

    // axios "puro": sem os interceptors desta instância
    const response = await axios.post(`${api.defaults.baseURL}/sessions/refresh`, {
      refresh_token: refreshToken,
    })
    const tokens = parseSessionResponse(response.data)
    authStorage.setTokens(tokens)
    return tokens
  })().finally(() => {
    refreshing = null
  })

  return refreshing
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!(error instanceof AxiosError) || error.response?.status !== 401 || !error.config) {
    throw error
  }

  const config = error.config as RetriableConfig
  const isSessionRoute = config.url?.startsWith('/sessions')

  if (config._retried || isSessionRoute || !authStorage.getRefreshToken()) {
    throw error
  }

  try {
    const { accessToken } = await refreshTokens()
    config._retried = true
    config.headers.Authorization = `Bearer ${accessToken}`
    return api(config)
  } catch {
    authStorage.clear()
    onSessionExpired()
    throw error
  }
})
