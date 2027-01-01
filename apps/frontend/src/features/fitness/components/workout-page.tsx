import { CheckCircle2, Clock, Dumbbell, HeartPulse, Pencil, PlayCircle, Plus, Trash2 } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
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
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { addWorkoutSet } from '@/features/fitness/api/add-workout-set'
import { deleteWorkout } from '@/features/fitness/api/delete-workout'
import { getWorkout } from '@/features/fitness/api/get-workout'
import { removeWorkoutSet } from '@/features/fitness/api/remove-workout-set'
import { updateWorkoutSet } from '@/features/fitness/api/update-workout-set'
import { ElapsedClock } from '@/features/fitness/components/elapsed-clock'
import { ExerciseDetailsDialog } from '@/features/fitness/components/exercise-details-dialog'
import { FinishWorkoutDialog } from '@/features/fitness/components/finish-workout-dialog'
import { type RestState, RestTimer } from '@/features/fitness/components/rest-timer'
import { WorkoutSetRow } from '@/features/fitness/components/workout-set-row'
import { StatTile } from '@/components/stat-tile'
import type { Exercise, Workout, WorkoutExercise, WorkoutSetValues } from '@/features/fitness/types'
import { formatDuration, formatWeight, workoutMinutes } from '@/features/fitness/utils/units'
import { getApiErrorMessage } from '@/lib/api-client'
import { formatDayLong } from '@/utils/day'

interface WorkoutPageProps {
  workout: Workout
  /** Lista de exercícios do usuário, para mostrar o vídeo de cada um. */
  exercises: Exercise[]
  /** Hora em que a tela carregou (ms), para o cronômetro começar certo. */
  loadedAt: number
  /** Depois de apagar o treino. */
  onDeleted: () => void
}

/** Recalcula o resumo do treino depois de uma mudança local (antes da resposta do servidor). */
function withSummary(workout: Workout): Workout {
  const sets = workout.exercises.flatMap((exercise) => exercise.sets.map((set) => ({ set, strength: exercise.kind === 'STRENGTH' })))
  const done = sets.filter(({ set }) => set.done)
  return {
    ...workout,
    summary: {
      setsDone: done.length,
      setsTotal: sets.length,
      volume: done.reduce((sum, { set, strength }) => sum + (strength ? (set.reps ?? 0) * (set.weight ?? 0) : 0), 0),
    },
  }
}

/**
 * Treino em andamento (ou já feito): marca as séries com repetições e carga, conta o descanso,
 * acrescenta ou tira séries e termina o treino.
 */
export function WorkoutPage({ workout: initial, exercises: initialList, loadedAt, onDeleted }: WorkoutPageProps) {
  const [workout, setWorkout] = useState(initial)
  const [rest, setRest] = useState<RestState | null>(null)
  const [finishOpen, setFinishOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [list, setList] = useState(initialList)
  const [viewing, setViewing] = useState<Exercise | { name: string } | null>(null)
  const view = (exercise: WorkoutExercise) =>
    setViewing(list.find((item) => item.id === exercise.exerciseId) ?? { name: exercise.name })

  // As mudanças vão ao servidor uma de cada vez, na ordem; a tela muda na hora (otimista)
  // e só aceita a resposta do servidor quando não há outra mudança na fila
  const queue = useRef(Promise.resolve())
  const pending = useRef(0)

  function mutate(request: () => Promise<Workout>, optimistic?: (current: Workout) => Workout) {
    if (optimistic) setWorkout((current) => withSummary(optimistic(current)))
    pending.current += 1
    queue.current = queue.current.then(async () => {
      let next: Workout | null = null
      try {
        next = await request()
      } catch (error) {
        toast.error(getApiErrorMessage(error))
        next = await getWorkout(workout.id).catch(() => null)
      } finally {
        pending.current -= 1
      }
      if (next && pending.current === 0) setWorkout(next)
    })
  }

  const mapSets = (setId: string, update: (set: WorkoutExercise['sets'][number]) => WorkoutExercise['sets'][number] | null) =>
    (current: Workout): Workout => ({
      ...current,
      exercises: current.exercises.map((exercise) => ({
        ...exercise,
        sets: exercise.sets.flatMap((set) => {
          if (set.id !== setId) return [set]
          const changed = update(set)
          return changed ? [changed] : []
        }),
      })),
    })

  function changeSet(exercise: WorkoutExercise, setId: string, values: WorkoutSetValues) {
    mutate(
      () => updateWorkoutSet(workout.id, setId, values),
      mapSets(setId, (set) => ({ ...set, ...values })),
    )
    // Série feita: começa o descanso do exercício
    if (values.done && exercise.restSeconds) {
      setRest({ exercise: exercise.name, endsAt: Date.now() + exercise.restSeconds * 1000, total: exercise.restSeconds })
    }
  }

  const closeRest = useCallback(() => setRest(null), [])

  async function confirmDelete() {
    setDeleting(true)
    try {
      await deleteWorkout(workout.id)
      toast.success(workout.inProgress ? 'Treino descartado.' : 'Treino apagado.')
      onDeleted()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
      setDeleting(false)
      setDeleteOpen(false)
    }
  }

  const { setsDone, setsTotal, volume } = workout.summary
  const missing = setsTotal - setsDone

  return (
    <div className="grid gap-6 pb-24">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">{workout.name}</h1>
            {workout.inProgress ? <Badge>Em andamento</Badge> : <Badge variant="secondary">Concluído</Badge>}
          </div>
          <p className="text-muted-foreground first-letter:uppercase">{formatDayLong(workout.date)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 />
            {workout.inProgress ? 'Descartar' : 'Apagar'}
          </Button>
          {workout.inProgress ? (
            <Button onClick={() => setFinishOpen(true)}>
              <CheckCircle2 />
              Terminar treino
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setFinishOpen(true)}>
              <Pencil />
              Observações
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatTile label={workout.inProgress ? 'Tempo' : 'Duração'}>
          {workout.inProgress ? (
            <ElapsedClock startedAt={workout.startedAt} initialNow={loadedAt} />
          ) : (
            formatDuration(workoutMinutes(workout.startedAt, workout.finishedAt!) * 60)
          )}
        </StatTile>
        <StatTile label="Séries">
          {setsDone}
          <span className="text-base font-normal text-muted-foreground">/{setsTotal}</span>
        </StatTile>
        <StatTile label="Volume">{formatWeight(volume)}</StatTile>
      </div>

      <div
        className="-mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Séries feitas"
        aria-valuemin={0}
        aria-valuemax={setsTotal}
        aria-valuenow={setsDone}
      >
        <div className="h-full rounded-full bg-positive transition-[width]" style={{ width: `${setsTotal ? (setsDone / setsTotal) * 100 : 0}%` }} />
      </div>

      {workout.notes && !workout.inProgress && (
        <p className="rounded-xl border bg-card px-4 py-3 text-sm whitespace-pre-line">{workout.notes}</p>
      )}

      {workout.exercises.map((exercise) => {
        const done = exercise.sets.filter((set) => set.done).length
        const Icon = exercise.kind === 'CARDIO' ? HeartPulse : Dumbbell
        return (
          <Card key={exercise.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Icon className="size-4 text-primary" />
                {exercise.name}
              </CardTitle>
              <CardDescription className="flex items-center gap-3 tabular-nums">
                <span>
                  {done} de {exercise.sets.length} {exercise.sets.length === 1 ? 'série' : 'séries'}
                </span>
                {exercise.restSeconds ? (
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {formatDuration(exercise.restSeconds)} de descanso
                  </span>
                ) : null}
              </CardDescription>
              <CardAction className="flex">
                <Button variant="ghost" size="sm" onClick={() => view(exercise)} title="Como fazer">
                  <PlayCircle />
                  {/* No celular fica só o ícone, para o nome do exercício caber */}
                  <span className="sr-only sm:not-sr-only">Como fazer</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => mutate(() => addWorkoutSet(workout.id, exercise.id))}
                >
                  <Plus />
                  Série
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <ol className="grid gap-1">
                {exercise.sets.map((set, index) => (
                  <WorkoutSetRow
                    key={set.id}
                    set={set}
                    index={index}
                    kind={exercise.kind}
                    exerciseName={exercise.name}
                    removable={exercise.sets.length > 1}
                    onChange={(values) => changeSet(exercise, set.id, values)}
                    onRemove={() =>
                      mutate(
                        () => removeWorkoutSet(workout.id, set.id),
                        mapSets(set.id, () => null),
                      )
                    }
                  />
                ))}
              </ol>
            </CardContent>
          </Card>
        )
      })}

      <ExerciseDetailsDialog
        exercise={viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        onSaved={(saved) => {
          setViewing(saved)
          setList((current) => current.map((item) => (item.id === saved.id ? saved : item)))
        }}
      />

      {rest && <RestTimer rest={rest} onChange={setRest} onClose={closeRest} />}

      <FinishWorkoutDialog
        open={finishOpen}
        onOpenChange={setFinishOpen}
        workout={workout}
        missingSets={missing}
        onFinished={(finished) => {
          setRest(null)
          setWorkout(finished)
        }}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{workout.inProgress ? 'Descartar este treino?' : 'Apagar este treino?'}</AlertDialogTitle>
            <AlertDialogDescription>
              As séries marcadas saem do histórico e da evolução da carga. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting ? 'Apagando...' : workout.inProgress ? 'Descartar' : 'Apagar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
