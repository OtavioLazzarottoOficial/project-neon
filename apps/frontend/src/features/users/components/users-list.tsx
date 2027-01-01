import { Link, useRouter } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Pagination } from '@/components/pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { PageMeta, UsersSearch } from '@/features/users/api/get-users'
import { DeleteUserDialog } from '@/features/users/components/delete-user-dialog'
import { UserActionsMenu } from '@/features/users/components/user-actions-menu'
import { UserFormDialog } from '@/features/users/components/user-form-dialog'
import { UsersFilters } from '@/features/users/components/users-filters'
import { useUserActions } from '@/features/users/hooks/use-user-actions'
import { listSearchState } from '@/features/users/utils/list-search-state'
import type { User } from '@/types/api'
import { formatDate, formatRole } from '@/utils/format'

interface UsersListProps {
  users: User[]
  /** Página atual, total de usuários e de páginas, vindos do backend. */
  meta: PageMeta
  currentUserId: string
  /** Página e filtros atuais (vêm da URL). */
  search: UsersSearch
  /** Troca a página ou os filtros; quem chama guarda o valor na URL. */
  onSearchChange: (search: UsersSearch, options?: { replace?: boolean }) => void
}

/** Tela de gerenciamento de usuários: filtros, tabela, paginação e ações. */
export function UsersList({ users, meta, currentUserId, search, onSearchChange }: UsersListProps) {
  const router = useRouter()
  // A página vem do backend (meta); daqui só os filtros
  const filters = { search: search.search, role: search.role, status: search.status }
  const hasFilters = Boolean(filters.search || filters.role || filters.status)
  const { page, perPage, total, totalPages } = meta
  const firstShown = (page - 1) * perPage + 1
  const lastShown = firstShown + users.length - 1

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<User | undefined>()
  const [deleting, setDeleting] = useState<User | undefined>()

  /** Recarrega a lista (o loader da rota) depois de uma mudança. */
  const reload = () => router.invalidate()
  const { busyId, toggleRole, toggleActive } = useUserActions(reload)

  function openForm(user?: User) {
    setEditing(user)
    setFormOpen(true)
  }

  const emptyMessage =
    filters.search && !filters.role && !filters.status
      ? `Nenhum usuário encontrado para "${filters.search}".`
      : hasFilters
        ? 'Nenhum usuário com esses filtros.'
        : 'Nenhum usuário nesta página.'

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="grid gap-1.5">
          <CardTitle>Usuários</CardTitle>
          <CardDescription>Crie, edite, ative, desative e exclua as contas do sistema.</CardDescription>
        </div>
        <Button onClick={() => openForm()}>
          <UserPlus />
          Novo usuário
        </Button>
      </CardHeader>
      <CardContent className="grid gap-4">
        {/* Filtro novo sempre volta para a primeira página */}
        <UsersFilters filters={filters} onChange={(next, options) => onSearchChange(next, options)} />

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Perfil</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Criado em</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}

            {users.map((user) => {
              const isMe = user.id === currentUserId

              return (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    <Link
                      to="/admin/users/$userId"
                      params={{ userId: user.id }}
                      state={listSearchState(search)}
                      className="underline-offset-4 hover:text-primary hover:underline"
                    >
                      {user.name}
                    </Link>
                    {isMe && <span className="ml-2 text-xs text-muted-foreground">(você)</span>}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.roles === 'ADMIN' ? 'default' : 'secondary'}>{formatRole(user.roles)}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.active ? 'outline' : 'destructive'}>{user.active ? 'Ativo' : 'Inativo'}</Badge>
                  </TableCell>
                  <TableCell>{formatDate(user.createdAt)}</TableCell>
                  <TableCell>
                    <UserActionsMenu
                      user={user}
                      listSearch={search}
                      isMe={isMe}
                      disabled={busyId === user.id}
                      onEdit={() => openForm(user)}
                      onToggleRole={() => void toggleRole(user)}
                      onToggleActive={() => void toggleActive(user)}
                      onDelete={() => setDeleting(user)}
                    />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          {/* Sem usuários, a mensagem da tabela já basta */}
          {total > 0 && (
            <span className="text-muted-foreground">
              Mostrando {firstShown}–{lastShown} de {total} {total === 1 ? 'usuário' : 'usuários'}
              {totalPages > 1 && ` · Página ${page} de ${totalPages}`}
            </span>
          )}
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={(next) => onSearchChange({ ...search, page: next })} />
          )}
        </div>
      </CardContent>

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editing}
        onSaved={async () => {
          await reload()
          toast.success(editing ? 'Usuário atualizado!' : 'Usuário criado!')
        }}
      />

      <DeleteUserDialog user={deleting} onClose={() => setDeleting(undefined)} onDeleted={reload} />
    </Card>
  )
}
