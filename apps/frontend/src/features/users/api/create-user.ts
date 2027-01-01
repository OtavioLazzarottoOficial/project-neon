import { api } from '@/lib/api-client'

/** Cria uma conta ativa, com o perfil de funcionário (POST /users). */
export async function createUser(data: { name: string; email: string; password: string }) {
  await api.post('/users', data)
}
