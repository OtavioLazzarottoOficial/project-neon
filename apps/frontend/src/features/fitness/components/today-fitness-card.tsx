import { Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, CheckCircle2, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { CurrentWorkoutBanner } from '@/features/fitness/components/current-workout-banner'
import { useStartWorkout } from '@/features/fitness/hooks/use-start-workout'
import type { Workout, WorkoutPlan } from '@/features/fitness/types'
import { plansForWeekday } from '@/features/fitness/utils/describe'
import { formatDuration, formatWeight, workoutMinutes } from '@/features/fitness/utils/units'

interface TodayFitnessCardProps {
  plans: WorkoutPlan[]
  /** Treino em andamento, se houver. */
  current: Workout | null
  /** Treinos de hoje (GET /workouts?date=). */
  todayWorkouts: Workout[]
  /** Dia da semana de hoje (0 = domingo). */
  weekday: number
  onOpenWorkout: (workoutId: string) => void
}

/** Academia na tela Hoje: o treino em andamento, os feitos hoje e as fichas do dia para começar. */
export function TodayFitnessCard({ plans, current, todayWorkouts, weekday, onOpenWorkout }: TodayFitnessCardProps) {
  const { start, startingId } = useStartWorkout(onOpenWorkout)
  const finished = todayWorkouts.filter((workout) => !workout.inProgress)
  const donePlanIds = new Set(todayWorkouts.map((workout) => workout.planId))
  // Fichas do dia que ainda não foram feitas hoje
  const toDo = plansForWeekday(plans, weekday).filter((plan) => !donePlanIds.has(plan.id))

  const description = current
    ? 'Treino em andamento.'
    : finished.length > 0
      ? 'Treino feito hoje.'
      : toDo.length > 0
        ? 'Dia de treino.'
        : plans.length > 0
          ? 'Nenhuma ficha marcada para hoje.'
          : 'Crie suas fichas para treinar com elas.'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Academia</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent className="grid gap-3">
        {current && <CurrentWorkoutBanner workout={current} onOpen={() => onOpenWorkout(current.id)} />}

        {finished.map((workout) => (
          <button
            key={workout.id}
            type="button"
            onClick={() => onOpenWorkout(workout.id)}
            className="flex items-center gap-3 rounded-xl border border-positive/30 bg-positive/10 px-3 py-2.5 text-left transition-colors hover:bg-positive/15"
          >
            <CheckCircle2 className="size-5 shrink-0 text-positive" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{workout.name}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {[
                  formatDuration(workoutMinutes(workout.startedAt, workout.finishedAt!) * 60),
                  `${workout.summary.setsDone} séries`,
                  workout.summary.volume > 0 && formatWeight(workout.summary.volume),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <ArrowRight className="size-4 text-muted-foreground" />
          </button>
        ))}

        {!current &&
          toDo.map((plan) => (
            <div key={plan.id} className="flex items-center gap-3 rounded-xl border px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{plan.name}</p>
                <p className="truncate text-xs text-muted-foreground">{plan.exercises.map((exercise) => exercise.name).join(', ')}</p>
              </div>
              <Button size="sm" disabled={startingId !== null} onClick={() => void start(plan.id)}>
                <Play />
                {startingId === plan.id ? 'Começando...' : 'Começar'}
              </Button>
            </div>
          ))}
      </CardContent>

      <CardFooter>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/fitness">
            {plans.length === 0 ? 'Criar fichas' : 'Ver fichas'}
            <ArrowUpRight />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
