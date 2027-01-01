import { Dumbbell, MoreHorizontal, Pencil, Play, Plus, Trash2 } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { deleteWorkoutPlan } from '@/features/fitness/api/delete-workout-plan'
import { CurrentWorkoutBanner } from '@/features/fitness/components/current-workout-banner'
import { ExerciseDetailsDialog } from '@/features/fitness/components/exercise-details-dialog'
import { PlanFormDialog } from '@/features/fitness/components/plan-form-dialog'
import { useStartWorkout } from '@/features/fitness/hooks/use-start-workout'
import type { Exercise, PlanExercise, Workout, WorkoutPlan } from '@/features/fitness/types'
import { describePlanDays, describePlanExercise } from '@/features/fitness/utils/describe'
import { getApiErrorMessage } from '@/lib/api-client'
import { cn } from '@/lib/utils'

interface PlansPageProps {
  plans: WorkoutPlan[]
  /** Lista de exercícios do usuário (para montar as fichas e ver os vídeos). */
  exercises: Exercise[]
  /** Treino em andamento, se houver. */
  current: Workout | null
  /** Dia da semana de hoje (0 = domingo), para destacar as fichas do dia. */
  weekday: number
  onOpenWorkout: (workoutId: string) => void
  onChanged: () => Promise<void> | void
}

/** Fichas de treino: criar, editar, apagar e começar o treino. As do dia aparecem primeiro. */
export function PlansPage({ plans, exercises, current, weekday, onOpenWorkout, onChanged }: PlansPageProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<WorkoutPlan | undefined>()
  const [deleting, setDeleting] = useState<WorkoutPlan | undefined>()
  const [pending, setPending] = useState(false)
  const [viewing, setViewing] = useState<Exercise | { name: string } | null>(null)
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]))
  const view = (item: PlanExercise) => setViewing((item.exerciseId && byId.get(item.exerciseId)) || { name: item.name })
  const { start, startingId } = useStartWorkout(onOpenWorkout)

  const isToday = (plan: WorkoutPlan) => plan.weekdays.includes(weekday)
  const ordered = [...plans.filter(isToday), ...plans.filter((plan) => !isToday(plan))]

  const openForm = (plan?: WorkoutPlan) => {
    setEditing(plan)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting) return
    setPending(true)
    try {
      await deleteWorkoutPlan(deleting.id)
      await onChanged()
      toast.success('Ficha apagada.')
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      setDeleting(undefined)
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Fichas</h1>
          <p className="text-muted-foreground">Monte seus treinos e marque cada série enquanto treina.</p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus />
          Nova ficha
        </Button>
      </div>

      {current && <CurrentWorkoutBanner workout={current} onOpen={() => onOpenWorkout(current.id)} />}

      {plans.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
              <Dumbbell className="size-6" />
            </span>
            <div>
              <p className="font-medium">Nenhuma ficha ainda</p>
              <p className="text-sm text-muted-foreground">Crie o Treino A, B... com os exercícios e os dias em que você faz.</p>
            </div>
            <Button variant="outline" onClick={() => openForm()}>
              <Plus />
              Criar a primeira ficha
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {ordered.map((plan) => {
            const today = isToday(plan)
            return (
              <Card key={plan.id} className={cn(today && 'ring-2 ring-primary/40')}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {plan.name}
                    {today && <Badge>Hoje</Badge>}
                  </CardTitle>
                  <CardDescription>
                    {describePlanDays(plan)} · {plan.exercises.length === 1 ? '1 exercício' : `${plan.exercises.length} exercícios`}
                  </CardDescription>
                  <CardAction>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Opções de ${plan.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openForm(plan)}>
                          <Pencil />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(plan)}>
                          <Trash2 />
                          Apagar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <ol className="grid gap-1.5 text-sm">
                    {plan.exercises.map((exercise) => (
                      <li key={exercise.id} className="flex items-baseline justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => view(exercise)}
                          className="truncate text-left underline-offset-4 hover:text-primary hover:underline focus-visible:underline focus-visible:outline-none"
                          title="Ver como fazer"
                        >
                          {exercise.name}
                        </button>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{describePlanExercise(exercise)}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
                <CardFooter>
                  <Button
                    variant={today ? 'default' : 'outline'}
                    className="w-full"
                    disabled={startingId !== null}
                    onClick={() => (current ? onOpenWorkout(current.id) : void start(plan.id))}
                  >
                    <Play />
                    {startingId === plan.id ? 'Começando...' : current?.planId === plan.id ? 'Continuar treino' : 'Começar treino'}
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}

      {formOpen && (
        <PlanFormDialog open={formOpen} onOpenChange={setFormOpen} plan={editing} exercises={exercises} onSaved={onChanged} />
      )}

      <ExerciseDetailsDialog exercise={viewing} onOpenChange={(open) => !open && setViewing(null)} onSaved={() => onChanged()} />

      <AlertDialog open={deleting !== undefined} onOpenChange={(open) => !open && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Os treinos já feitos com esta ficha continuam no histórico e na evolução.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={pending} onClick={() => void confirmDelete()}>
              {pending ? 'Apagando...' : 'Apagar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
