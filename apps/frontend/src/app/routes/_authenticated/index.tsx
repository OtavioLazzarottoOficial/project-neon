import { createFileRoute, useRouter } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { Welcome } from '@/features/account/components/welcome'
import { getAccounts } from '@/features/finance/api/get-accounts'
import { getCategories } from '@/features/finance/api/get-categories'
import { getDashboard } from '@/features/finance/api/get-dashboard'
import { getTransactions } from '@/features/finance/api/get-transactions'
import { TodayFinanceCard } from '@/features/finance/components/today-finance-card'
import { getCurrentWorkout } from '@/features/fitness/api/get-current-workout'
import { getWorkoutPlans } from '@/features/fitness/api/get-workout-plans'
import { getWorkouts } from '@/features/fitness/api/get-workouts'
import { TodayFitnessCard } from '@/features/fitness/components/today-fitness-card'
import { getNutritionDay } from '@/features/nutrition/api/get-nutrition-day'
import { TodayNutritionCard } from '@/features/nutrition/components/today-nutrition-card'
import { getDayTasks } from '@/features/tasks/api/get-day-tasks'
import { TodayTasksCard } from '@/features/tasks/components/today-tasks-card'
import { today, weekdayOf } from '@/utils/day'

/**
 * Tela Hoje (início): o resumo do dia de cada módulo. Cada feature fornece o próprio cartão;
 * a junção fica aqui, na camada app, porque uma feature não importa de outra.
 */
export const Route = createFileRoute('/_authenticated/')({
  loader: async () => {
    const day = today()
    const month = day.slice(0, 7)
    const [dayTasks, dashboard, monthTransactions, accounts, categories, plans, current, todayWorkouts, nutrition] = await Promise.all([
      getDayTasks(day),
      getDashboard(month),
      getTransactions(month),
      getAccounts(),
      getCategories(),
      getWorkoutPlans(),
      getCurrentWorkout(),
      getWorkouts({ date: day }),
      getNutritionDay(day),
    ])
    return {
      day,
      hour: new Date().getHours(),
      dayTasks,
      fitness: { plans, current, todayWorkouts, weekday: weekdayOf(day) },
      nutrition,
      finance: { dashboard, transactions: monthTransactions.transactions, accounts, categories },
    }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: TodayRoute,
})

function TodayRoute() {
  // O usuário logado já vem do layout (_authenticated.tsx): não precisa buscar de novo
  const { me } = Route.useRouteContext()
  const { day, hour, dayTasks, fitness, nutrition, finance } = Route.useLoaderData()
  const router = useRouter()
  const navigate = Route.useNavigate()
  const reload = () => router.invalidate()

  return (
    <div className="grid gap-6">
      <Welcome name={me.name} day={day} hour={hour} />
      <div className="grid items-start gap-6 md:grid-cols-2">
        <TodayTasksCard dayTasks={dayTasks} onChanged={reload} />
        <TodayFitnessCard
          {...fitness}
          onOpenWorkout={(workoutId) => navigate({ to: '/fitness/workouts/$workoutId', params: { workoutId } })}
        />
        <TodayNutritionCard day={nutrition} />
        <TodayFinanceCard today={day} {...finance} onSaved={reload} />
      </div>
    </div>
  )
}
