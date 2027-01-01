import { z } from 'zod'
import { api } from '@/lib/api-client'
import { type User, userSchema } from '@/types/api'

/** Busca um usuário pelo id (GET /users/:id). */
export async function getUser(id: string): Promise<User> {
  const response = await api.get(`/users/${id}`)
  return z.object({ user: userSchema }).parse(response.data).user
}
