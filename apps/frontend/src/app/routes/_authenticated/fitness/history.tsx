import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getWorkouts, historySearchSchema } from '@/features/fitness/api/get-workouts'
import { HistoryPage } from '@/features/fitness/components/history-page'
import { currentMonth } from '@/utils/month'

export const Route = createFileRoute('/_authenticated/fitness/history')({
  validateSearch: historySearchSchema,
  // Sem ?month na URL, mostra o mês atual
  loaderDeps: ({ search: { month } }) => ({ month: month ?? currentMonth() }),
  loader: async ({ deps: { month } }) => ({ month, workouts: await getWorkouts({ month }) }),
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: HistoryRoute,
})

function HistoryRoute() {
  const { month, workouts } = Route.useLoaderData()
  const navigate = Route.useNavigate()

  return (
    <HistoryPage
      month={month}
      workouts={workouts}
      onMonthChange={(next) => navigate({ search: { month: next === currentMonth() ? undefined : next } })}
    />
  )
}
