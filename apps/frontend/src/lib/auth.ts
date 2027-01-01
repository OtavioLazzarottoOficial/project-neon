import { z } from 'zod'
import { api, parseSessionResponse } from '@/lib/api-client'
import { authStorage } from '@/lib/auth-storage'
import { type User, userSchema } from '@/types/api'

/** Sessão do usuário: entrar, sair e ler os próprios dados. */

/** `remember` ("Mantenha-me conectado"): a sessão continua depois de fechar o navegador. */
export async function signIn({ remember = true, ...credentials }: { email: string; password: string; remember?: boolean }) {
  const response = await api.post('/sessions', credentials)
  authStorage.setTokens(parseSessionResponse(response.data), { remember })
}

export async function signOut() {
  const refreshToken = authStorage.getRefreshToken()
  authStorage.clear()

  if (refreshToken) {
    // Encerra a sessão no backend; se falhar, os tokens locais já foram apagados
    await api.post('/sessions/logout', { refresh_token: refreshToken }).catch(() => {})
  }
}

export async function getMe(): Promise<User> {
  const response = await api.get('/me')
  return z.object({ user: userSchema }).parse(response.data).user
}
