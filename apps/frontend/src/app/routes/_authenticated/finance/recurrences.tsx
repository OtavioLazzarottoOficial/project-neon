import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getAccounts } from '@/features/finance/api/get-accounts'
import { getCategories } from '@/features/finance/api/get-categories'
import { getRecurrences } from '@/features/finance/api/get-recurrences'
import { RecurrencesPage } from '@/features/finance/components/recurrences-page'

export const Route = createFileRoute('/_authenticated/finance/recurrences')({
  loader: async () => {
    const [categories, recurrences, accounts] = await Promise.all([getCategories(), getRecurrences(), getAccounts()])
    return { categories, recurrences, accounts }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: RecurrencesRoute,
})

function RecurrencesRoute() {
  return <RecurrencesPage {...Route.useLoaderData()} />
}
