import { api } from '@/lib/api-client'

/** Altera nome e e-mail de um usuário (PUT /users/:id). */
export async function updateUser(id: string, data: { name: string; email: string }) {
  await api.put(`/users/${id}`, data)
}
