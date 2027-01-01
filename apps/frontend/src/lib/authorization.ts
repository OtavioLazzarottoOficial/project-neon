import type { Role } from '@/types/api'

/**
 * O que cada perfil pode fazer na interface. Para liberar algo a outro perfil,
 * acrescente-o à lista da permissão. Serve para mostrar ou esconder menus e
 * barrar páginas: quem garante o acesso de verdade é o backend (403).
 */
const permissions = {
  /** Listar, criar, editar, ativar, desativar e excluir usuários (/admin/users). */
  'users:manage': ['ADMIN'],
} as const satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof permissions

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false
  return (permissions[permission] as readonly Role[]).includes(role)
}
