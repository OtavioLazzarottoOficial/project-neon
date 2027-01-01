import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getNutritionHistory, historySearchSchema } from '@/features/nutrition/api/get-nutrition-history'
import { HistoryPage } from '@/features/nutrition/components/history-page'
import { shiftDay, startOfWeek, today } from '@/utils/day'

export const Route = createFileRoute('/_authenticated/nutrition/history')({
  validateSearch: historySearchSchema,
  // Qualquer dia da URL vira a segunda-feira da semana; sem ?week, a semana atual
  loaderDeps: ({ search: { week } }) => ({ week: startOfWeek(week ?? today()) }),
  loader: async ({ deps: { week } }) => ({ week, today: today(), ...(await getNutritionHistory(week, shiftDay(week, 6))) }),
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: HistoryRoute,
})

function HistoryRoute() {
  const { week, today: day, days, goals } = Route.useLoaderData()
  const navigate = Route.useNavigate()

  return (
    <HistoryPage
      week={week}
      days={days}
      goals={goals}
      today={day}
      // A semana atual fica sem ?week
      onWeekChange={(next) => navigate({ search: { week: next === startOfWeek(today()) ? undefined : next } })}
    />
  )
}
