import { Link, useNavigate } from '@tanstack/react-router'
import { Dumbbell, House, ListChecks, Menu, Utensils, Wallet } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { UserMenu } from '@/components/layouts/user-menu'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { signOut } from '@/lib/auth'
import type { User } from '@/types/api'

// Item ativo: fundo índigo claro e texto em índigo
const navLinkClass =
  'flex h-9 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[status=active]:bg-primary/10 data-[status=active]:font-medium data-[status=active]:text-primary'

const MODULES = [
  { to: '/tasks', label: 'Tarefas', icon: ListChecks },
  { to: '/fitness', label: 'Academia', icon: Dumbbell },
  { to: '/nutrition', label: 'Alimentação', icon: Utensils },
  { to: '/finance', label: 'Finanças', icon: Wallet },
] as const

/** Início e os módulos, um embaixo do outro. `onNavigate` fecha a gaveta do celular. */
function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Principal" className="grid gap-1 px-3">
      <Link to="/" activeOptions={{ exact: true, includeSearch: false }} className={navLinkClass} onClick={onNavigate}>
        <House aria-hidden className="size-4" />
        Início
      </Link>
      <p className="mt-4 mb-1 px-3 text-xs font-medium text-muted-foreground">Módulos</p>
      {MODULES.map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} className={navLinkClass} onClick={onNavigate}>
          <Icon aria-hidden className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  )
}

interface AppLayoutProps {
  /** Usuário logado (GET /me), para o menu da engrenagem. */
  user: User
  children: ReactNode
}

/**
 * Moldura das páginas de quem está logado: barra lateral à esquerda (logo, Início, módulos e, no pé, a conta),
 * barra de cima com o tema no canto direito e o conteúdo embaixo. No celular e no tablet (abaixo de 1024 px), a barra vira uma gaveta aberta pelo botão do cabeçalho.
 */
export function AppLayout({ user, children }: AppLayoutProps) {
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    await navigate({ to: '/login', search: { redirect: undefined } })
  }

  return (
    <div className="min-h-svh bg-muted lg:pl-60 dark:bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r bg-background max-lg:hidden">
        <Link to="/" className="flex h-14 shrink-0 items-center border-b px-6" aria-label="Início">
          <Logo markClassName="size-6" />
        </Link>
        <div className="flex-1 overflow-y-auto py-3">
          <SidebarNav />
        </div>
        <div className="border-t p-3">
          <UserMenu user={user} onSignOut={handleSignOut} variant="sidebar" />
        </div>
      </aside>

      {/* Barra de cima: o tema no canto direito; abaixo de 1024 px, também o botão da gaveta, o logo e a engrenagem */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b bg-background px-2 sm:px-4 lg:px-6">
        <div className="flex items-center gap-1 lg:hidden">
          <Button variant="ghost" size="icon" aria-label="Abrir o menu" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <Link to="/" aria-label="Início">
            <Logo markClassName="size-6" />
          </Link>
        </div>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <div className="lg:hidden">
            <UserMenu user={user} onSignOut={handleSignOut} />
          </div>
        </div>
      </header>
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="w-64 gap-0 bg-background p-0 lg:hidden">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Início e os módulos do sistema.</SheetDescription>
          <div className="flex h-14 shrink-0 items-center border-b px-6">
            <Logo markClassName="size-6" />
          </div>
          <div className="flex-1 overflow-y-auto py-3">
            <SidebarNav onNavigate={() => setDrawerOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <main className="mx-auto max-w-5xl p-4 sm:p-6">{children}</main>
    </div>
  )
}
