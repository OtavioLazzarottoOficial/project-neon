import { createFileRoute, redirect } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getUsers, usersSearchSchema } from '@/features/users/api/get-users'
import { UsersList } from '@/features/users/components/users-list'

export const Route = createFileRoute('/_authenticated/admin/users/')({
  validateSearch: usersSearchSchema,
  loaderDeps: ({ search: { page = 1, search = '', role, status } }) => ({ page, search, role, status }),
  loader: async ({ deps: { page, ...filters } }) => {
    const result = await getUsers(page, filters)

    // Página que não existe mais (ex.: excluiu o último usuário dela, link antigo): vai para a última
    if (page > result.meta.totalPages) {
      throw redirect({
        to: '/admin/users',
        search: { ...filters, search: filters.search || undefined, page: result.meta.totalPages },
        replace: true,
      })
    }
    return result
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: UsersPage,
})

function UsersPage() {
  const { users, meta } = Route.useLoaderData()
  const search = Route.useSearch()
  const { me } = Route.useRouteContext()
  const navigate = Route.useNavigate()

  return (
    <UsersList
      users={users}
      meta={meta}
      currentUserId={me.id}
      search={search}
      onSearchChange={(next, options) => navigate({ search: next, replace: options?.replace })}
    />
  )
}
