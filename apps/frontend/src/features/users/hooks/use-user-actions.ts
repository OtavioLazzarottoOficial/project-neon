import { useState } from 'react'
import { toast } from 'sonner'
import { changeUserRole } from '@/features/users/api/change-user-role'
import { setUserActive } from '@/features/users/api/set-user-active'
import { getApiErrorMessage } from '@/lib/api-client'
import type { User } from '@/types/api'
import { formatRole } from '@/utils/format'

/**
 * Ações rápidas sobre um usuário (trocar o perfil, ativar ou desativar).
 * Depois de cada uma, chama `onChanged` (para recarregar os dados) e avisa o resultado.
 */
export function useUserActions(onChanged: () => Promise<void> | void) {
  const [busyId, setBusyId] = useState<string | null>(null)

  async function run(user: User, action: () => Promise<void>, success: string) {
    setBusyId(user.id)
    try {
      await action()
      await onChanged()
      toast.success(success)
    } catch (error) {
      // 409: último administrador ativo, ou a própria conta
      toast.error(getApiErrorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  function toggleRole(user: User) {
    const role = user.roles === 'ADMIN' ? 'EMPLOYEE' : 'ADMIN'
    return run(user, () => changeUserRole(user.id, role), `${user.name} agora é ${formatRole(role).toLowerCase()}.`)
  }

  function toggleActive(user: User) {
    return run(
      user,
      () => setUserActive(user.id, !user.active),
      `${user.name} foi ${user.active ? 'desativado' : 'ativado'}.`,
    )
  }

  return { busyId, toggleRole, toggleActive }
}
