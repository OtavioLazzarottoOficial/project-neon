import { api } from '@/lib/api-client'

/** Cria a nova senha com o token do link (POST /password/reset). */
export async function resetPassword(data: { token: string; newPassword: string }) {
  await api.post('/password/reset', data)
}
