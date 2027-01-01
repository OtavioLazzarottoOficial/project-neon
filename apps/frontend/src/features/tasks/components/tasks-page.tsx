import { useRouter } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { deleteTask } from '@/features/tasks/api/delete-task'
import { setTaskDone } from '@/features/tasks/api/set-task-done'
import { updateTask } from '@/features/tasks/api/update-task'
import { DayNavigator } from '@/components/day-navigator'
import { TaskFormDialog } from '@/features/tasks/components/task-form-dialog'
import { TaskItem } from '@/features/tasks/components/task-item'
import type { DayTasks, Task } from '@/features/tasks/types'
import { getApiErrorMessage } from '@/lib/api-client'
import { today } from '@/utils/day'

interface TasksPageProps {
  dayTasks: DayTasks
  onDateChange: (date: string) => void
}

/** Tarefas do dia: marcar como feita, criar, editar e apagar; no dia de hoje, também as atrasadas. */
export function TasksPage({ dayTasks, onDateChange }: TasksPageProps) {
  const router = useRouter()
  const reload = () => router.invalidate()
  const { date, tasks } = dayTasks
  const isToday = date === today()
  // As atrasadas aparecem só no dia de hoje
  const overdue = isToday ? dayTasks.overdue : []

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Task | undefined>()
  const [deleting, setDeleting] = useState<Task | undefined>()
  const [pending, setPending] = useState(false)
  // Marcação otimista: a caixa muda na hora, enquanto o servidor confirma
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({})

  const isDone = (task: Task) => optimistic[task.id] ?? task.done

  async function toggle(task: Task, done: boolean) {
    setOptimistic((current) => ({ ...current, [task.id]: done }))
    try {
      await setTaskDone(task.id, done, date)
      await reload()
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

  async function moveToToday(task: Task) {
    try {
      await updateTask(task.id, {
        title: task.title,
        notes: task.notes,
        date: today(),
        time: task.time,
        important: task.important,
        weekdays: task.weekdays,
      })
      await reload()
      toast.success(`“${task.title}” passou para hoje.`)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setPending(true)
    try {
      await deleteTask(deleting.id)
      await reload()
      toast.success('Tarefa apagada.')
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      setDeleting(undefined)
    }
  }

  const openForm = (task?: Task) => {
    setEditing(task)
    setFormOpen(true)
  }

  // Feitas descem para o fim, mantendo a ordem do servidor (importantes, depois horário)
  const ordered = [...tasks.filter((task) => !isDone(task)), ...tasks.filter((task) => isDone(task))]
  const doneCount = tasks.filter(isDone).length

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Tarefas</h1>
          <p className="text-muted-foreground">O que fazer em cada dia, do que é de uma vez ao que se repete.</p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus />
          Nova tarefa
        </Button>
      </div>

      <DayNavigator date={date} onChange={onDateChange} />

      {overdue.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Atrasadas</CardTitle>
            <CardDescription>Ficaram para trás. Faça, passe para hoje ou apague.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {overdue.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  done={isDone(task)}
                  overdue
                  onToggle={(done) => void toggle(task, done)}
                  onEdit={() => openForm(task)}
                  onDelete={() => setDeleting(task)}
                  onMoveToToday={() => void moveToToday(task)}
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
          <div className="grid gap-1">
            <CardTitle>{isToday ? 'Hoje' : 'Neste dia'}</CardTitle>
            <CardDescription>Importantes primeiro, depois pelo horário.</CardDescription>
          </div>
          {tasks.length > 0 && (
            <div className="grid min-w-32 gap-1.5 text-right">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground tabular-nums">{doneCount}</span> de{' '}
                <span className="tabular-nums">{tasks.length}</span> feitas
              </p>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Tarefas feitas"
                aria-valuemin={0}
                aria-valuemax={tasks.length}
                aria-valuenow={doneCount}
              >
                <div className="h-full rounded-full bg-positive transition-[width]" style={{ width: `${(doneCount / tasks.length) * 100}%` }} />
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <div className="grid justify-items-center gap-3 py-8 text-center">
              <p className="text-muted-foreground">
                {isToday ? 'Nada para hoje ainda.' : 'Nada neste dia.'} Anote o que precisa fazer, de uma vez ou toda semana.
              </p>
              <Button variant="outline" onClick={() => openForm()}>
                <Plus />
                Adicionar tarefa
              </Button>
            </div>
          ) : (
            <ul className="divide-y">
              {ordered.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  done={isDone(task)}
                  onToggle={(done) => void toggle(task, done)}
                  onEdit={() => openForm(task)}
                  onDelete={() => setDeleting(task)}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editing}
        defaultDate={date}
        onSaved={reload}
      />

      <AlertDialog open={deleting !== undefined} onOpenChange={(open) => !open && !pending && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.repeats
                ? 'Ela some de todos os dias, junto com o histórico do que foi feito.'
                : 'A tarefa sai da lista.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(event) => {
                // Mantém o diálogo aberto enquanto apaga
                event.preventDefault()
                void confirmDelete()
              }}
            >
              {pending ? 'Apagando...' : 'Apagar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
