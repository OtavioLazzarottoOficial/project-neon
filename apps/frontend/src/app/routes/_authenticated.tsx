import { Outlet, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { AppLayout } from '@/components/layouts/app-layout'
import { PageError } from '@/components/page-status'
import { ChangePasswordDialog } from '@/features/account/components/change-password-dialog'
import { ProfileDialog } from '@/features/account/components/profile-dialog'
import { accountDialogSearchSchema } from '@/features/account/utils/account-dialog-search'
import { getMe } from '@/lib/auth'

/**
 * Layout das páginas que exigem login: sem sessão, manda para /login.
 * Carrega o usuário logado (GET /me) e o põe no contexto como `me`, para o
 * menu do cabeçalho e para as rotas filhas checarem permissões. Roda de novo
 * a cada navegação e em router.invalidate(), então nome e perfil ficam em dia.
 * O ?account=profile|password abre os modais da conta sobre qualquer página.
 */
export const Route = createFileRoute('/_authenticated')({
  validateSearch: accountDialogSearchSchema,
  beforeLoad: async ({ context, location }) => {
    if (!context.auth.isAuthenticated()) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
    return { me: await getMe() }
  },
  // Sem o usuário não há como montar o menu: mostra o erro sozinho na tela
  errorComponent: ({ error }) => (
    <main className="p-6">
      <PageError error={error} />
    </main>
  ),
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  const { me } = Route.useRouteContext()
  const { account } = Route.useSearch()
  const navigate = useNavigate()

  // Fecha o modal tirando o ?account da URL, sem sair da página atual
  function closeDialog(open: boolean) {
    if (!open) void navigate({ to: '.', search: (prev) => ({ ...prev, account: undefined }), replace: true })
  }

  return (
    <AppLayout user={me}>
      <Outlet />
      <ProfileDialog open={account === 'profile'} onOpenChange={closeDialog} user={me} />
      <ChangePasswordDialog open={account === 'password'} onOpenChange={closeDialog} />
    </AppLayout>
  )
}
