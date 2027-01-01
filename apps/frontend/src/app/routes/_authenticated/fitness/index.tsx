import { createFileRoute, useRouter } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getCurrentWorkout } from '@/features/fitness/api/get-current-workout'
import { getExercises } from '@/features/fitness/api/get-exercises'
import { getWorkoutPlans } from '@/features/fitness/api/get-workout-plans'
import { PlansPage } from '@/features/fitness/components/plans-page'
import { today, weekdayOf } from '@/utils/day'

export const Route = createFileRoute('/_authenticated/fitness/')({
  loader: async () => {
    const [plans, current, exercises] = await Promise.all([getWorkoutPlans(), getCurrentWorkout(), getExercises()])
    return { plans, current, exercises, weekday: weekdayOf(today()) }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: FitnessRoute,
})

function FitnessRoute() {
  const data = Route.useLoaderData()
  const navigate = Route.useNavigate()
  const router = useRouter()

  return (
    <PlansPage
      {...data}
      onOpenWorkout={(workoutId) => navigate({ to: '/fitness/workouts/$workoutId', params: { workoutId } })}
      onChanged={() => router.invalidate()}
    />
  )
}
