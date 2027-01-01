import { Link } from '@tanstack/react-router'
import { ChevronRight, Dumbbell } from 'lucide-react'
import { MonthNavigator } from '@/components/month-navigator'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { StatTile } from '@/components/stat-tile'
import type { Workout, WorkoutExercise } from '@/features/fitness/types'
import { formatDistance, formatDuration, formatWeight, workoutMinutes } from '@/features/fitness/utils/units'
import { formatDayShort, weekdayOf } from '@/utils/day'
import { WEEKDAYS } from '@/utils/weekdays'

interface HistoryPageProps {
  month: string
  workouts: Workout[]
  onMonthChange: (month: string) => void
}

/** O que foi feito em cada exercício: "40 kg × 10, 10, 8" ou "20 min · 3 km". */
function describeDone(exercise: WorkoutExercise) {
  const done = exercise.sets.filter((set) => set.done)
  if (done.length === 0) return 'não feito'
  if (exercise.kind === 'CARDIO') {
    return done
      .map((set) =>
        [set.durationSeconds !== null && formatDuration(set.durationSeconds), set.distanceMeters !== null && formatDistance(set.distanceMeters)]
          .filter(Boolean)
          .join(' · '),
      )
      .filter(Boolean)
      .join(', ') || 'feito'
  }
  // Agrupa as séries seguidas com a mesma carga: "40 kg × 10, 10 · 45 kg × 8"
  const groups: { weight: number | null; reps: (number | null)[] }[] = []
  for (const set of done) {
    const last = groups.at(-1)
    if (last && last.weight === set.weight) last.reps.push(set.reps)
    else groups.push({ weight: set.weight, reps: [set.reps] })
  }
  return groups
    .map((group) => `${group.weight !== null ? formatWeight(group.weight) : 'sem carga'} × ${group.reps.map((reps) => reps ?? '?').join(', ')}`)
    .join(' · ')
}

/** Treinos de um mês: resumo no topo e cada treino com o que foi feito. */
export function HistoryPage({ month, workouts, onMonthChange }: HistoryPageProps) {
  const finished = workouts.filter((workout) => !workout.inProgress)
  const totalMinutes = finished.reduce((sum, workout) => sum + workoutMinutes(workout.startedAt, workout.finishedAt!), 0)
  const totalVolume = workouts.reduce((sum, workout) => sum + workout.summary.volume, 0)
  const days = new Set(workouts.map((workout) => workout.date)).size

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Histórico</h1>
          <p className="text-muted-foreground">Os treinos feitos em cada mês.</p>
        </div>
        <MonthNavigator month={month} onChange={onMonthChange} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Dias de treino">{days}</StatTile>
        <StatTile label="Tempo treinando">{totalMinutes > 0 ? formatDuration(totalMinutes * 60) : '—'}</StatTile>
        <StatTile label="Volume">{formatWeight(totalVolume)}</StatTile>
      </div>

      {workouts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Dumbbell className="size-6 text-muted-foreground" />
            <p className="text-muted-foreground">Nenhum treino neste mês.</p>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {workouts.map((workout) => (
            <li key={workout.id}>
              <Link
                to="/fitness/workouts/$workoutId"
                params={{ workoutId: workout.id }}
                className="group block rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <div className="flex items-start gap-3">
                  <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-muted py-1.5 text-center">
                    <span className="text-xs text-muted-foreground">{WEEKDAYS[weekdayOf(workout.date)].short}</span>
                    <span className="text-lg leading-tight font-semibold tabular-nums">{workout.date.slice(8)}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium">
                      {workout.name}
                      {workout.inProgress && <Badge>Em andamento</Badge>}
                    </p>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {[
                        formatDayShort(workout.date),
                        !workout.inProgress && formatDuration(workoutMinutes(workout.startedAt, workout.finishedAt!) * 60),
                        `${workout.summary.setsDone} de ${workout.summary.setsTotal} séries`,
                        workout.summary.volume > 0 && formatWeight(workout.summary.volume),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <ul className="mt-2 grid gap-0.5 text-sm">
                      {workout.exercises.map((exercise) => (
                        <li key={exercise.id} className="flex gap-2">
                          <span className="shrink-0">{exercise.name}</span>
                          <span className="truncate text-muted-foreground tabular-nums">{describeDone(exercise)}</span>
                        </li>
                      ))}
                    </ul>
                    {workout.notes && <p className="mt-2 text-sm text-muted-foreground italic">“{workout.notes}”</p>}
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
