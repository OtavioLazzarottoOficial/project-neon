import { api } from '@/lib/api-client'

/** Pede o e-mail com o link de recuperação (POST /password/forgot). */
export async function requestPasswordReset(email: string) {
  await api.post('/password/forgot', { email })
}
