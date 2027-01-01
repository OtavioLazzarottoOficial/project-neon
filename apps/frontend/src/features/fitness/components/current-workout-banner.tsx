import { ArrowRight, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Workout } from '@/features/fitness/types'

interface CurrentWorkoutBannerProps {
  workout: Workout
  onOpen: () => void
}

/** Aviso do treino em andamento, com o atalho para continuar. */
export function CurrentWorkoutBanner({ workout, onOpen }: CurrentWorkoutBannerProps) {
  const { setsDone, setsTotal } = workout.summary

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 bg-accent px-4 py-3">
      <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Timer className="size-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{workout.name} em andamento</p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {setsDone} de {setsTotal} séries feitas
        </p>
      </div>
      <Button onClick={onOpen}>
        Continuar
        <ArrowRight />
      </Button>
    </div>
  )
}
