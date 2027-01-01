import { createFileRoute, redirect } from '@tanstack/react-router'
import { can } from '@/lib/authorization'

/**
 * Layout das páginas de administração: só entra quem tem a permissão
 * (ver lib/authorization.ts); quem não tem volta para o início.
 * O backend também recusa (403) as rotas de admin.
 */
export const Route = createFileRoute('/_authenticated/admin')({
  beforeLoad: ({ context }) => {
    if (!can(context.me.roles, 'users:manage')) {
      throw redirect({ to: '/' })
    }
  },
})
