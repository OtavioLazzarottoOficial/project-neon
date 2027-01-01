import { createFileRoute, useRouter } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getFoods } from '@/features/nutrition/api/get-foods'
import { getNutritionDay, nutritionSearchSchema } from '@/features/nutrition/api/get-nutrition-day'
import { DiaryPage } from '@/features/nutrition/components/diary-page'
import { today } from '@/utils/day'

export const Route = createFileRoute('/_authenticated/nutrition/')({
  validateSearch: nutritionSearchSchema,
  // Sem ?date na URL, mostra hoje (no fuso de quem usa)
  loaderDeps: ({ search: { date } }) => ({ date: date ?? today() }),
  loader: async ({ deps: { date } }) => {
    const [day, foods] = await Promise.all([getNutritionDay(date), getFoods()])
    return { day, foods }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: DiaryRoute,
})

function DiaryRoute() {
  const { day, foods } = Route.useLoaderData()
  const navigate = Route.useNavigate()
  const router = useRouter()

  return (
    <DiaryPage
      day={day}
      foods={foods}
      // Hoje fica sem ?date, para a URL valer em qualquer dia
      onDateChange={(date) => navigate({ search: { date: date === today() ? undefined : date } })}
      onChanged={() => router.invalidate()}
    />
  )
}
