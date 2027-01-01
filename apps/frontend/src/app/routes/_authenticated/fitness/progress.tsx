import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getWorkoutProgress, progressSearchSchema } from '@/features/fitness/api/get-workout-progress'
import { ProgressPage } from '@/features/fitness/components/progress-page'

export const Route = createFileRoute('/_authenticated/fitness/progress')({
  validateSearch: progressSearchSchema,
  loader: async () => ({ exercises: await getWorkoutProgress() }),
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: ProgressRoute,
})

function ProgressRoute() {
  const { exercises } = Route.useLoaderData()
  const { exercise } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <ProgressPage
      exercises={exercises}
      selected={exercise}
      onSelect={(name) => navigate({ search: { exercise: name }, replace: true })}
    />
  )
}
