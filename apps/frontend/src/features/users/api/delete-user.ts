import { api } from '@/lib/api-client'

/** Exclui um usuário de vez (DELETE /users/:id). */
export async function deleteUser(id: string) {
  await api.delete(`/users/${id}`)
}
