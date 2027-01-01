import type { Role } from '@/types/api'

const roleLabels: Record<Role, string> = {
  ADMIN: 'Administrador',
  EMPLOYEE: 'Funcionário',
}

export function formatRole(role: Role) {
  return roleLabels[role]
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

/** Data curta em pt-BR, por exemplo 28/12/2026. */
export function formatDate(date: Date) {
  return dateFormat.format(date)
}
