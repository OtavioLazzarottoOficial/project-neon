import { Plus, SkipForward, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatClock } from '@/features/fitness/utils/units'

export interface RestState {
  /** Exercício da série que acabou de ser feita. */
  exercise: string
  /** Quando o descanso acaba (Date.now() em ms). */
  endsAt: number
  /** Duração total, para a barra. */
  total: number
}

interface RestTimerProps {
  rest: RestState
  onChange: (rest: RestState) => void
  onClose: () => void
}

/** Barra fixa embaixo com a contagem do descanso; avisa (e vibra no celular) quando acaba. */
export function RestTimer({ rest, onChange, onClose }: RestTimerProps) {
  const [remaining, setRemaining] = useState(rest.total)
  const finished = useRef(false)

  useEffect(() => {
    finished.current = false
    const tick = () => {
      const left = Math.ceil((rest.endsAt - Date.now()) / 1000)
      setRemaining(Math.max(0, left))
      if (left <= 0 && !finished.current) {
        finished.current = true
        navigator.vibrate?.([200, 100, 200])
        window.setTimeout(onClose, 1500)
      }
    }
    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [rest.endsAt, onClose])

  const done = remaining === 0
  const progress = rest.total > 0 ? remaining / rest.total : 0

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4" role="timer" aria-live="polite">
      <div className="mx-auto flex max-w-xl items-center gap-3 overflow-hidden rounded-2xl border bg-popover p-3 pr-2 text-popover-foreground shadow-lg">
        <div className="relative flex size-11 shrink-0 items-center justify-center">
          <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="22" cy="22" r="19" className="fill-none stroke-muted" strokeWidth="4" />
            <circle
              cx="22"
              cy="22"
              r="19"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - progress}
              strokeLinecap="round"
              className="fill-none stroke-primary transition-[stroke-dashoffset] duration-300"
              strokeWidth="4"
            />
          </svg>
          <Timer className="size-4 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-2xl leading-none font-semibold tabular-nums">{done ? 'Bora!' : formatClock(remaining)}</p>
          <p className="truncate text-xs text-muted-foreground">{done ? 'Descanso acabou: próxima série.' : `Descanso · ${rest.exercise}`}</p>
        </div>
        {!done && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onChange({ ...rest, endsAt: rest.endsAt + 15_000, total: rest.total + 15 })}
          >
            <Plus />
            15 s
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onClose}>
          <SkipForward />
          {done ? 'Fechar' : 'Pular'}
        </Button>
      </div>
    </div>
  )
}
