import type { HistoryDay } from '@/features/nutrition/api/get-nutrition-history'
import { formatGrams, formatKcal } from '@/features/nutrition/utils/nutrients'
import { cn } from '@/lib/utils'
import { formatDayShort, weekdayOf } from '@/utils/day'
import { WEEKDAYS } from '@/utils/weekdays'

/** Topo "redondo" do eixo (passos de 250, 500, 1.000 kcal), com folga acima do maior valor. */
function axisTop(max: number) {
  const step = [250, 500, 1000, 2000].find((candidate) => max / candidate <= 4) ?? 5000
  let top = Math.ceil((max * 1.05) / step) * step
  // Número par de passos, para o meio do eixo também ser redondo
  if (Math.round(top / step) % 2 === 1) top += step
  return Math.max(top, 500)
}

interface WeekCaloriesChartProps {
  days: HistoryDay[]
  goal: number | null
  /** Hoje ("2026-12-29"): os dias depois ficam vazios. */
  today: string
}

/**
 * Barras das calorias de cada dia da semana, com a linha tracejada da meta. Acima da meta, a barra fica em alerta
 * (e a dica diz "acima da meta"). Passe o mouse (ou o foco) numa coluna para ver as macros.
 */
export function WeekCaloriesChart({ days, goal, today }: WeekCaloriesChartProps) {
  const top = axisTop(Math.max(goal ?? 0, ...days.map((day) => day.calories)))
  const y = (value: number) => (value / top) * 100

  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-2">
      <div className="relative h-52 w-16 text-right text-xs text-muted-foreground tabular-nums" aria-hidden>
        {[top, top / 2, 0].map((tick, index) => (
          <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${index * 50}%` }}>
            {formatKcal(tick)}
          </span>
        ))}
      </div>

      <div className="relative h-52">
        {[0, 50].map((position) => (
          <div key={position} className="absolute inset-x-0 border-t border-border" style={{ top: `${position}%` }} />
        ))}
        <div className="absolute inset-x-0 bottom-0 border-t border-muted-foreground/40" />
        {goal !== null && (
          <div className="absolute inset-x-0 border-t-2 border-dashed border-foreground/50" style={{ bottom: `${y(goal)}%` }} aria-hidden>
            <span className="absolute -top-5 right-0 rounded bg-card px-1 text-xs text-muted-foreground tabular-nums">
              Meta {formatKcal(goal)}
            </span>
          </div>
        )}

        <div className="absolute inset-0 grid grid-cols-7">
          {days.map((day) => {
            const future = day.date > today
            const over = goal !== null && day.calories > goal
            const label = future
              ? `${formatDayShort(day.date)}: ainda não chegou`
              : day.entries === 0
                ? `${formatDayShort(day.date)}: nada registrado`
                : `${formatDayShort(day.date)}: ${formatKcal(day.calories)}${over ? ', acima da meta' : ''}`
            return (
              <div key={day.date} tabIndex={future ? -1 : 0} aria-label={label} className="group relative flex h-full justify-center outline-none">
                {day.entries > 0 && (
                  <span
                    className={cn(
                      'absolute bottom-0 w-[min(60%,2.5rem)] rounded-t-[4px] transition-opacity group-hover:opacity-80',
                      over ? 'bg-warning' : 'bg-primary',
                    )}
                    style={{ height: `${Math.max(y(day.calories), 1)}%` }}
                  />
                )}
                {!future && (
                  <div
                    // Logo acima da barra (ou da base, no dia sem registro), sem sair do gráfico
                    style={{ bottom: `calc(${Math.min(day.entries > 0 ? y(day.calories) : 0, 70)}% + 0.5rem)` }}
                    className="pointer-events-none absolute z-10 hidden w-max rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md group-hover:block group-focus-visible:block"
                  >
                    <p className="mb-0.5 font-medium">{formatDayShort(day.date)}</p>
                    {day.entries === 0 ? (
                      <p className="text-muted-foreground">Nada registrado</p>
                    ) : (
                      <>
                        <p className="tabular-nums">
                          {formatKcal(day.calories)}
                          {over && <span className="text-muted-foreground"> · acima da meta</span>}
                        </p>
                        <p className="text-muted-foreground tabular-nums">
                          P {formatGrams(day.protein)} · C {formatGrams(day.carbs)} · G {formatGrams(day.fat)}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div />
      <div className="grid grid-cols-7 pt-1.5 text-center text-xs text-muted-foreground" aria-hidden>
        {days.map((day) => (
          <span key={day.date} className={cn(day.date === today && 'font-medium text-foreground')}>
            {WEEKDAYS[weekdayOf(day.date)].short} {Number(day.date.slice(8))}
          </span>
        ))}
      </div>
    </div>
  )
}
