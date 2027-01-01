import { Link } from '@tanstack/react-router'
import { KeyRound, LogOut, Settings, UserRound, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { can } from '@/lib/authorization'
import type { User } from '@/types/api'

interface UserMenuProps {
  user: User
  onSignOut: () => void
}

/**
 * Menu da engrenagem no canto do cabeçalho: a conta de quem está logado e,
 * conforme o perfil (ver lib/authorization.ts), a administração.
 */
export function UserMenu({ user, onSignOut }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-1 px-2" aria-label={`Menu de ${user.name}`}>
          <Settings className="size-5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
          {/* Os modais da conta abrem por cima da página atual (?account=... na URL) */}
          <DropdownMenuItem asChild>
            <Link to="." search={(prev) => ({ ...prev, account: 'profile' })}>
              <UserRound />
              Meus dados
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="." search={(prev) => ({ ...prev, account: 'password' })}>
              <KeyRound />
              Alterar senha
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        {can(user.roles, 'users:manage') && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Administração</DropdownMenuLabel>
              <DropdownMenuItem asChild>
                <Link to="/admin/users">
                  <Users />
                  Gerenciar usuários
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut}>
          <LogOut />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
