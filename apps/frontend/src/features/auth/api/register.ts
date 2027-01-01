import { api } from '@/lib/api-client'

/**
 * Cria a própria conta (POST /users, rota pública). A conta nasce ativa,
 * com o perfil de funcionário. Não devolve sessão: depois é preciso entrar.
 */
export async function register(data: { name: string; email: string; password: string }) {
  await api.post('/users', data)
}
