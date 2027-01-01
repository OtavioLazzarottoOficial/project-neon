import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getDayTasks, tasksSearchSchema } from '@/features/tasks/api/get-day-tasks'
import { TasksPage } from '@/features/tasks/components/tasks-page'
import { today } from '@/utils/day'

export const Route = createFileRoute('/_authenticated/tasks')({
  validateSearch: tasksSearchSchema,
  // Sem ?date na URL, mostra hoje (no fuso de quem usa)
  loaderDeps: ({ search: { date } }) => ({ date: date ?? today() }),
  loader: async ({ deps: { date } }) => ({ dayTasks: await getDayTasks(date) }),
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: TasksRoute,
})

function TasksRoute() {
  const { dayTasks } = Route.useLoaderData()
  const navigate = Route.useNavigate()

  // Hoje fica sem ?date, para a URL valer em qualquer dia
  return <TasksPage dayTasks={dayTasks} onDateChange={(date) => navigate({ search: { date: date === today() ? undefined : date } })} />
}
