import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getExercises } from '@/features/fitness/api/get-exercises'
import { getWorkout } from '@/features/fitness/api/get-workout'
import { WorkoutPage } from '@/features/fitness/components/workout-page'

export const Route = createFileRoute('/_authenticated/fitness/workouts/$workoutId')({
  loader: async ({ params }) => {
    const [workout, exercises] = await Promise.all([getWorkout(params.workoutId), getExercises()])
    return { workout, exercises, loadedAt: Date.now() }
  },
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: WorkoutRoute,
})

function WorkoutRoute() {
  const { workout, exercises, loadedAt } = Route.useLoaderData()
  const navigate = Route.useNavigate()

  // key: outro treino na mesma rota começa a tela do zero
  return <WorkoutPage key={workout.id} workout={workout} exercises={exercises} loadedAt={loadedAt} onDeleted={() => navigate({ to: '/fitness' })} />
}
