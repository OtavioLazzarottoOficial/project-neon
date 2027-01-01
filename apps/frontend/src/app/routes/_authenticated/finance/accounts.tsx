import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getAccounts } from '@/features/finance/api/get-accounts'
import { dashboardSearchSchema } from '@/features/finance/api/get-dashboard'
import { getTransfers } from '@/features/finance/api/get-transfers'
import { AccountsPage } from '@/features/finance/components/accounts-page'
import { currentMonth } from '@/features/finance/utils/month'

export const Route = createFileRoute('/_authenticated/finance/accounts')({
  // ?month= escolhe o mês das transferências (sem ele, o atual)
  validateSearch: dashboardSearchSchema,
  loaderDeps: ({ search: { month } }) => ({ month: month ?? currentMonth() }),
  loader: async ({ deps: { month } }) => {
    const [accounts, transfers] = await Promise.all([getAccounts(), getTransfers(month)])
    return { month, accounts, transfers }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: AccountsRoute,
})

function AccountsRoute() {
  const navigate = Route.useNavigate()

  return <AccountsPage {...Route.useLoaderData()} onMonthChange={(month) => navigate({ search: { month } })} />
}
