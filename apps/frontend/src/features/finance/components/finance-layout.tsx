import { Link, Outlet } from '@tanstack/react-router'

const tabs = [
  { to: '/finance', label: 'Painel', exact: true },
  { to: '/finance/transactions', label: 'Lançamentos', exact: false },
  { to: '/finance/recurrences', label: 'Recorrentes', exact: false },
  { to: '/finance/accounts', label: 'Contas', exact: false },
  { to: '/finance/categories', label: 'Categorias', exact: false },
] as const

/** Seção Finanças: abas das telas do módulo e a tela aberta embaixo. */
export function FinanceLayout() {
  return (
    <div className="grid gap-6">
      <nav aria-label="Finanças" className="-mx-1 flex gap-1 overflow-x-auto px-1 text-sm">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            activeOptions={{ exact: tab.exact, includeSearch: false }}
            className="shrink-0 rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground data-[status=active]:bg-background data-[status=active]:font-medium data-[status=active]:text-foreground data-[status=active]:shadow-xs dark:hover:bg-muted dark:data-[status=active]:bg-muted"
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
