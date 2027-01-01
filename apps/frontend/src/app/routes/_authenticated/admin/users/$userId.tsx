import { Link, createFileRoute, notFound, useLocation } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { PageError, PageLoading } from '@/components/page-status'
import { Button } from '@/components/ui/button'
import { getUser } from '@/features/users/api/get-user'
import { UserDetails } from '@/features/users/components/user-details'
import { readListSearch } from '@/features/users/utils/list-search-state'

export const Route = createFileRoute('/_authenticated/admin/users/$userId')({
  loader: async ({ params }) => {
    try {
      return await getUser(params.userId)
    } catch (error) {
      // 404: não existe; 400: o id nem é um UUID
      if (error instanceof AxiosError && (error.response?.status === 404 || error.response?.status === 400)) {
        throw notFound()
      }
      throw error
    }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  notFoundComponent: UserNotFound,
  component: UserDetailsPage,
})

function UserDetailsPage() {
  const user = Route.useLoaderData()
  const { me } = Route.useRouteContext()
  const navigate = Route.useNavigate()
  const listSearch = useLocation({ select: (location) => readListSearch(location.state) })

  return (
    <UserDetails
      user={user}
      currentUserId={me.id}
      listSearch={listSearch}
      onDeleted={() => navigate({ to: '/admin/users', search: listSearch, replace: true })}
    />
  )
}

function UserNotFound() {
  const listSearch = useLocation({ select: (location) => readListSearch(location.state) })

  return (
    <div className="grid gap-3">
      <p className="text-muted-foreground">Usuário não encontrado. Ele pode ter sido excluído.</p>
      <Button variant="outline" className="w-fit" asChild>
        <Link to="/admin/users" search={listSearch}>
          Voltar para a lista
        </Link>
      </Button>
    </div>
  )
}
