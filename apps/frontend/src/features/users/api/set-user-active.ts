import { api } from '@/lib/api-client'

/** Ativa ou desativa um usuário (PATCH /users/:id/activate ou /deactivate). */
export async function setUserActive(id: string, active: boolean) {
  await api.patch(`/users/${id}/${active ? 'activate' : 'deactivate'}`)
}
