import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface StatTileProps {
  label: string
  children: ReactNode
  /** Linha pequena embaixo do número (ex.: o dia). */
  hint?: string
  tone?: 'positive'
}

/** Número de destaque com o nome em cima (tempo, séries, volume...). */
export function StatTile({ label, children, hint, tone }: StatTileProps) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('text-xl font-semibold tabular-nums', tone === 'positive' && 'text-positive')}>{children}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
