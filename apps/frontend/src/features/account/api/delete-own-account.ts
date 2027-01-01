import { api } from '@/lib/api-client'
import { authStorage } from '@/lib/auth-storage'

/**
 * Exclui a conta do usuário logado (DELETE /me), confirmando com a senha.
 * Não tem volta: os tokens deste navegador são apagados em seguida.
 */
export async function deleteOwnAccount(password: string) {
  await api.delete('/me', { data: { password } })
  authStorage.clear()
}
