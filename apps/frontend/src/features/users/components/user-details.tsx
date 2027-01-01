import { Link, useRouter } from '@tanstack/react-router'
import { ArrowLeft, Pencil, ShieldCheck, ShieldOff, Trash2, UserCheck, UserX } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { DeleteUserDialog } from '@/features/users/components/delete-user-dialog'
import { UserFormDialog } from '@/features/users/components/user-form-dialog'
import { useUserActions } from '@/features/users/hooks/use-user-actions'
import type { UsersSearch } from '@/features/users/api/get-users'
import type { User } from '@/types/api'
import { formatRole } from '@/utils/format'

interface UserDetailsProps {
  user: User
  currentUserId: string
  /** Página e filtros da lista de onde a pessoa veio, para o "Voltar para a lista". */
  listSearch: UsersSearch
  /** Chamado depois de excluir o usuário; quem chama decide para onde ir. */
  onDeleted: () => Promise<void> | void
}

const dateTimeFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' })

/** Dados de um usuário e as ações do ADMIN sobre ele. */
export function UserDetails({ user, currentUserId, listSearch, onDeleted }: UserDetailsProps) {
  const router = useRouter()
  const reload = () => router.invalidate()
  const isMe = user.id === currentUserId

  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { busyId, toggleRole, toggleActive } = useUserActions(reload)
  const busy = busyId === user.id

  return (
    <div className="grid max-w-2xl gap-4">
      <Button variant="ghost" size="sm" className="w-fit" asChild>
        <Link to="/admin/users" search={listSearch}>
          <ArrowLeft />
          Voltar para a lista
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
            {user.name}
            {isMe && <span className="text-sm font-normal text-muted-foreground">(você)</span>}
          </CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 text-sm">
            <dt className="text-muted-foreground">Perfil</dt>
            <dd>
              <Badge variant={user.roles === 'ADMIN' ? 'default' : 'secondary'}>{formatRole(user.roles)}</Badge>
            </dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <Badge variant={user.active ? 'outline' : 'destructive'}>{user.active ? 'Ativo' : 'Inativo'}</Badge>
              {!user.active && <span className="ml-2 text-muted-foreground">Não consegue entrar no sistema.</span>}
            </dd>
            <dt className="text-muted-foreground">Criado em</dt>
            <dd>{dateTimeFormat.format(user.createdAt)}</dd>
            <dt className="text-muted-foreground">ID</dt>
            <dd className="font-mono text-xs break-all">{user.id}</dd>
          </dl>
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2 border-t">
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil />
            Editar
          </Button>

          {isMe ? (
            <Button variant="outline" asChild>
              <Link to="." search={(prev) => ({ ...prev, account: 'profile' })}>
                Gerenciar a minha conta
              </Link>
            </Button>
          ) : (
            <>
              <Button variant="outline" disabled={busy} onClick={() => void toggleRole(user)}>
                {user.roles === 'ADMIN' ? <ShieldOff /> : <ShieldCheck />}
                {user.roles === 'ADMIN' ? 'Tornar funcionário' : 'Tornar administrador'}
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => void toggleActive(user)}>
                {user.active ? <UserX /> : <UserCheck />}
                {user.active ? 'Desativar' : 'Ativar'}
              </Button>
              <Button variant="destructive" className="ml-auto" disabled={busy} onClick={() => setDeleting(true)}>
                <Trash2 />
                Excluir
              </Button>
            </>
          )}
        </CardFooter>
      </Card>

      {isMe && (
        <p className="text-sm text-muted-foreground">
          Por segurança, você não pode mudar o próprio perfil, desativar nem excluir a sua conta por aqui.
        </p>
      )}

      <UserFormDialog
        open={editing}
        onOpenChange={setEditing}
        user={user}
        onSaved={async () => {
          await reload()
          toast.success('Usuário atualizado!')
        }}
      />

      <DeleteUserDialog user={deleting ? user : undefined} onClose={() => setDeleting(false)} onDeleted={onDeleted} />
    </div>
  )
}
