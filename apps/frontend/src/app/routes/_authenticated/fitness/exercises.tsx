import { createFileRoute, useRouter } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getExercises } from '@/features/fitness/api/get-exercises'
import { ExercisesPage } from '@/features/fitness/components/exercises-page'

export const Route = createFileRoute('/_authenticated/fitness/exercises')({
  loader: async () => ({ exercises: await getExercises() }),
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: ExercisesRoute,
})

function ExercisesRoute() {
  const { exercises } = Route.useLoaderData()
  const router = useRouter()

  return <ExercisesPage exercises={exercises} onChanged={() => router.invalidate()} />
}
