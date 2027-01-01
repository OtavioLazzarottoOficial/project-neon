import { api } from '@/lib/api-client'
import type { Role } from '@/types/api'

/** Troca o perfil de um usuário (PATCH /users/:id/role). */
export async function changeUserRole(id: string, role: Role) {
  await api.patch(`/users/${id}/role`, { roles: role })
}
