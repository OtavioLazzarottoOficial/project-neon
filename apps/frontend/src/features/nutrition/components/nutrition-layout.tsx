import { Link, Outlet } from '@tanstack/react-router'

const tabs = [
  { to: '/nutrition', label: 'Diário', exact: true },
  { to: '/nutrition/history', label: 'Histórico', exact: false },
  { to: '/nutrition/foods', label: 'Alimentos', exact: false },
] as const

/** Seção Alimentação: abas (Diário, Histórico e Alimentos) e a tela aberta embaixo. */
export function NutritionLayout() {
  return (
    <div className="grid gap-6">
      <nav aria-label="Alimentação" className="-mx-1 flex gap-1 overflow-x-auto px-1 text-sm">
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
