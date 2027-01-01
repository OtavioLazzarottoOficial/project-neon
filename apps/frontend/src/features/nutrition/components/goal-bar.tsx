import { cn } from '@/lib/utils'

interface GoalBarProps {
  value: number
  goal: number
  label: string
  /** "limit": passar da meta é alerta (calorias). "target": chegar é bom (proteína, água). */
  kind?: 'limit' | 'target'
  className?: string
}

/** Barra do quanto já foi da meta do dia. */
export function GoalBar({ value, goal, label, kind = 'target', className }: GoalBarProps) {
  const share = goal > 0 ? value / goal : 0
  const percent = Math.round(share * 100)
  const tone = kind === 'limit' ? (share > 1 ? 'bg-warning' : 'bg-primary') : share >= 1 ? 'bg-positive' : 'bg-primary'

  return (
    <span
      role="progressbar"
      aria-label={`${label}: ${percent}% da meta`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, percent)}
      className={cn('block h-2 overflow-hidden rounded-full bg-muted', className)}
    >
      <span className={cn('block h-full rounded-r-[4px] transition-[width]', tone)} style={{ width: `${Math.min(share, 1) * 100}%` }} />
    </span>
  )
}
