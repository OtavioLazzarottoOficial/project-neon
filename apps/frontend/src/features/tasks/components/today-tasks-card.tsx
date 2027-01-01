import { Link } from '@tanstack/react-router'
import { ArrowUpRight, CalendarClock, Clock, Plus, Star } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { setTaskDone } from '@/features/tasks/api/set-task-done'
import { TaskFormDialog } from '@/features/tasks/components/task-form-dialog'
import type { DayTasks, Task } from '@/features/tasks/types'
import { getApiErrorMessage } from '@/lib/api-client'
import { cn } from '@/lib/utils'

interface TodayTasksCardProps {
  /** Tarefas de hoje (GET /tasks com o dia local). */
  dayTasks: DayTasks
  onChanged: () => Promise<void> | void
}

const MAX_LISTED = 6

/** Resumo de tarefas na tela Hoje: o que falta, marcar como feita e quantas estão atrasadas. */
export function TodayTasksCard({ dayTasks, onChanged }: TodayTasksCardProps) {
  const { date, tasks, overdue } = dayTasks
  const [formOpen, setFormOpen] = useState(false)
  // Marcação otimista: a caixa muda na hora, enquanto o servidor confirma
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({})
  const isDone = (task: Task) => optimistic[task.id] ?? task.done

  async function toggle(task: Task, done: boolean) {
    setOptimistic((current) => ({ ...current, [task.id]: done }))
    try {
      await setTaskDone(task.id, done, date)
      await onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setOptimistic((current) => {
        const next = { ...current }
        delete next[task.id]
        return next
      })
    }
  }

  // O que falta primeiro; as feitas descem
  const ordered = [...tasks.filter((task) => !isDone(task)), ...tasks.filter((task) => isDone(task))]
  const doneCount = tasks.filter(isDone).length
  const allDone = tasks.length > 0 && doneCount === tasks.length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tarefas</CardTitle>
        <CardDescription>
          {tasks.length === 0
            ? 'Nada marcado para hoje.'
            : allDone
              ? 'Tudo feito por hoje.'
              : `${doneCount} de ${tasks.length} feitas hoje.`}
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" onClick={() => setFormOpen(true)}>
            <Plus />
            Tarefa
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-4">
        {tasks.length > 0 && (
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Tarefas feitas hoje"
            aria-valuemin={0}
            aria-valuemax={tasks.length}
            aria-valuenow={doneCount}
          >
            <div
              className="h-full rounded-full bg-positive transition-[width]"
              style={{ width: `${(doneCount / tasks.length) * 100}%` }}
            />
          </div>
        )}

        {overdue.length > 0 && (
          <Link
            to="/tasks"
            className="flex items-center gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-sm text-destructive transition-colors hover:bg-destructive/5"
          >
            <CalendarClock className="size-4" />
            {overdue.length === 1 ? '1 tarefa atrasada' : `${overdue.length} tarefas atrasadas`}
            <ArrowUpRight className="ml-auto size-4" />
          </Link>
        )}

        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Anote o que precisa fazer hoje, de uma vez ou toda semana.</p>
        ) : (
          <ul className="grid gap-2.5">
            {ordered.slice(0, MAX_LISTED).map((task) => {
              const done = isDone(task)
              const id = `today-task-${task.id}`
              return (
                <li key={task.id} className="flex items-center gap-3">
                  <Checkbox
                    id={id}
                    className="size-5"
                    checked={done}
                    onCheckedChange={(checked) => void toggle(task, checked === true)}
                    aria-label={done ? `Desmarcar “${task.title}”` : `Marcar “${task.title}” como feita`}
                  />
                  <label
                    htmlFor={id}
                    className={cn(
                      'flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-sm',
                      done && 'text-muted-foreground line-through',
                    )}
                  >
                    {task.important && <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-label="Importante" />}
                    <span className="truncate">{task.title}</span>
                  </label>
                  {task.time && (
                    <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
                      <Clock className="size-3.5" />
                      {task.time}
                    </span>
                  )}
                </li>
              )
            })}
            {tasks.length > MAX_LISTED && (
              <li className="text-sm text-muted-foreground">e mais {tasks.length - MAX_LISTED}</li>
            )}
          </ul>
        )}
      </CardContent>

      <CardFooter>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/tasks">
            Ver tarefas
            <ArrowUpRight />
          </Link>
        </Button>
      </CardFooter>

      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} defaultDate={date} onSaved={onChanged} />
    </Card>
  )
}
