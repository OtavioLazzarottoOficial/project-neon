import { api } from '@/lib/api-client'

/** Atualiza nome e e-mail do usuário logado (PUT /me). */
export async function updateProfile(data: { name: string; email: string }) {
  await api.put('/me', data)
}
