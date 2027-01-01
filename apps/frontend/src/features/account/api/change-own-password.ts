import { api, parseSessionResponse } from '@/lib/api-client'
import { authStorage } from '@/lib/auth-storage'

/**
 * Troca a senha do usuário logado. O backend encerra todas as sessões e
 * devolve uma nova para este navegador, que fica guardada no lugar da antiga.
 */
export async function changeOwnPassword(data: { currentPassword: string; newPassword: string }) {
  const response = await api.patch('/me/password', data)
  authStorage.setTokens(parseSessionResponse(response.data))
}
