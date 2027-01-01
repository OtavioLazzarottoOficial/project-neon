import { Link, useNavigate } from '@tanstack/react-router'
import { Dumbbell, ListChecks, Utensils, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo, LogoMark } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { UserMenu } from '@/components/layouts/user-menu'
import { signOut } from '@/lib/auth'
import { cn } from '@/lib/utils'
import type { User } from '@/types/api'

// Item ativo: texto em índigo com um traço embaixo, na altura da borda do cabeçalho
const navLinkClass =
  'relative flex h-full items-center text-muted-foreground transition-colors hover:text-foreground data-[status=active]:font-medium data-[status=active]:text-primary data-[status=active]:after:absolute data-[status=active]:after:inset-x-0 data-[status=active]:after:-bottom-px data-[status=active]:after:h-0.5 data-[status=active]:after:rounded-full data-[status=active]:after:bg-primary'

const MODULES = [
  { to: '/tasks', label: 'Tarefas', icon: ListChecks },
  { to: '/fitness', label: 'Academia', icon: Dumbbell },
  { to: '/nutrition', label: 'Alimentação', icon: Utensils },
  { to: '/finance', label: 'Finanças', icon: Wallet },
] as const

interface AppLayoutProps {
  /** Usuário logado (GET /me), para o menu da engrenagem. */
  user: User
  children: ReactNode
}

/** Moldura das páginas de quem está logado: menu no topo e o conteúdo embaixo. */
export function AppLayout({ user, children }: AppLayoutProps) {
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    await navigate({ to: '/login', search: { redirect: undefined } })
  }

  return (
    <div className="min-h-svh bg-muted dark:bg-background">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <nav className="flex h-full items-center gap-5 text-sm sm:gap-6">
            <Link to="/" className="sm:mr-2" aria-label="Início">
              <LogoMark className="size-6 sm:hidden" />
              <Logo markClassName="size-6" className="max-sm:hidden" />
            </Link>
            {/* No celular, o logo já leva ao início */}
            <Link to="/" activeOptions={{ exact: true, includeSearch: false }} className={cn(navLinkClass, 'max-sm:hidden')}>
              Início
            </Link>
            {MODULES.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className={navLinkClass} title={label}>
                {/* No celular só o ícone, para os quatro módulos caberem em 375 px */}
                <Icon aria-hidden className="size-5 sm:hidden" />
                <span className="max-sm:sr-only">{label}</span>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <UserMenu user={user} onSignOut={handleSignOut} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4 sm:p-6">{children}</main>
    </div>
  )
}
