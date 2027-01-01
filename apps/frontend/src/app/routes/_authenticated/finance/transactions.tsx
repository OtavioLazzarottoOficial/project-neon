import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getAccounts } from '@/features/finance/api/get-accounts'
import { getCategories } from '@/features/finance/api/get-categories'
import { getTransactions, transactionsSearchSchema } from '@/features/finance/api/get-transactions'
import { TransactionsPage } from '@/features/finance/components/transactions-page'
import { currentMonth } from '@/features/finance/utils/month'

export const Route = createFileRoute('/_authenticated/finance/transactions')({
  validateSearch: transactionsSearchSchema,
  // Sem ?month na URL, mostra o mês atual
  loaderDeps: ({ search: { month, type, categoryId, accountId } }) => ({
    month: month ?? currentMonth(),
    type,
    categoryId,
    accountId,
  }),
  loader: async ({ deps: { month, ...filters } }) => {
    const [categories, accounts, result] = await Promise.all([
      getCategories(),
      getAccounts(),
      getTransactions(month, filters),
    ])
    return { month, filters, categories, accounts, ...result }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: TransactionsRoute,
})

function TransactionsRoute() {
  const data = Route.useLoaderData()
  const navigate = Route.useNavigate()

  return (
    <TransactionsPage
      {...data}
      onSearchChange={({ month, type, categoryId, accountId }) => navigate({ search: { month, type, categoryId, accountId } })}
    />
  )
}
