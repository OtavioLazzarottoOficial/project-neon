import { Link } from '@tanstack/react-router'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { UsersSearch } from '@/features/users/api/get-users'
import { listSearchState } from '@/features/users/utils/list-search-state'
import type { User } from '@/types/api'

interface UserActionsMenuProps {
  user: User
  /** Página e filtros da lista, para o "Voltar" da página de detalhes. */
  listSearch: UsersSearch
  /** É a conta de quem está logado: o backend não deixa mudar o perfil, desativar nem excluir. */
  isMe: boolean
  disabled: boolean
  onEdit: () => void
  onToggleRole: () => void
  onToggleActive: () => void
  onDelete: () => void
}

/** Menu "⋯" de uma linha da tabela de usuários. */
export function UserActionsMenu({
  user,
  listSearch,
  isMe,
  disabled,
  onEdit,
  onToggleRole,
  onToggleActive,
  onDelete,
}: UserActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" disabled={disabled} aria-label={`Ações para ${user.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <Link to="/admin/users/$userId" params={{ userId: user.id }} state={listSearchState(listSearch)}>
            Ver detalhes
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onEdit}>Editar</DropdownMenuItem>
        {isMe ? (
          <DropdownMenuItem asChild>
            <Link to="." search={(prev) => ({ ...prev, account: 'profile' })}>
              Gerenciar a minha conta
            </Link>
          </DropdownMenuItem>
        ) : (
          <>
            <DropdownMenuItem onSelect={onToggleRole}>
              {user.roles === 'ADMIN' ? 'Tornar funcionário' : 'Tornar administrador'}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onToggleActive}>{user.active ? 'Desativar' : 'Ativar'}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              Excluir
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
