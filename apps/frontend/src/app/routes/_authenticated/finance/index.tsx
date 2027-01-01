import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getAccounts } from '@/features/finance/api/get-accounts'
import { getCategories } from '@/features/finance/api/get-categories'
import { dashboardSearchSchema, getDashboard } from '@/features/finance/api/get-dashboard'
import { FinanceDashboard } from '@/features/finance/components/finance-dashboard'
import { currentMonth } from '@/features/finance/utils/month'

export const Route = createFileRoute('/_authenticated/finance/')({
  validateSearch: dashboardSearchSchema,
  // Sem ?month na URL, mostra o mês atual
  loaderDeps: ({ search: { month } }) => ({ month: month ?? currentMonth() }),
  loader: async ({ deps: { month } }) => {
    const [categories, dashboard, accounts] = await Promise.all([getCategories(), getDashboard(month), getAccounts()])
    return { month, categories, dashboard, accounts }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: FinanceDashboardRoute,
})

function FinanceDashboardRoute() {
  const data = Route.useLoaderData()
  const navigate = Route.useNavigate()

  return (
    <FinanceDashboard
      {...data}
      heading={
        <div>
          <h1 className="text-xl font-semibold">Painel</h1>
          <p className="text-muted-foreground">Como está o seu dinheiro no mês.</p>
        </div>
      }
      onMonthChange={(month) => navigate({ search: (prev) => ({ ...prev, month }) })}
    />
  )
}
