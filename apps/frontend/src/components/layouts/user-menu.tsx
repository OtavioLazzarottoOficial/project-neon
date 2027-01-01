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
  /** `icon`: só a engrenagem (cabeçalho do celular); `sidebar`: nome, e-mail e engrenagem no pé da barra lateral. */
  variant?: 'icon' | 'sidebar'
}

/**
 * Menu da engrenagem: a conta de quem está logado e, conforme o perfil (ver lib/authorization.ts),
 * a administração. Fica no pé da barra lateral (ou no cabeçalho, no celular).
 */
export function UserMenu({ user, onSignOut, variant = 'icon' }: UserMenuProps) {
  const sidebar = variant === 'sidebar'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {sidebar ? (
          <Button variant="ghost" className="h-auto w-full justify-between gap-2 px-2 py-2 text-left" aria-label={`Menu de ${user.name}`}>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{user.name}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
            </span>
            <Settings className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        ) : (
          <Button variant="ghost" className="h-9 gap-1 px-2" aria-label={`Menu de ${user.name}`}>
            <Settings className="size-5 text-muted-foreground" />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={sidebar ? 'start' : 'end'} side={sidebar ? 'top' : 'bottom'} className="w-60">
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
