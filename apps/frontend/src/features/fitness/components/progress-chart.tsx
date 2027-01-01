import type { ExerciseProgress } from '@/features/fitness/types'
import { formatWeight } from '@/features/fitness/utils/units'
import { cn } from '@/lib/utils'
import { formatDayShort } from '@/utils/day'

/** Limites "redondos" do eixo, em kg: passo de 2,5, 5, 10, 20... conforme a faixa, com o meio também redondo. */
function axisRange(values: number[]) {
  const low = Math.min(...values) / 1000
  const high = Math.max(...values) / 1000
  const span = Math.max(high - low, 5)
  const step = [2.5, 5, 10, 20, 25, 50, 100].find((candidate) => span / candidate <= 4) ?? 200
  const bottom = Math.max(0, Math.floor((low - step / 2) / step) * step)
  let top = Math.ceil((high + step / 2) / step) * step
  // Número par de passos, para o meio do eixo também ser redondo
  if (Math.round((top - bottom) / step) % 2 === 1) top += step
  return { bottom: bottom * 1000, top: top * 1000 }
}

interface ProgressChartProps {
  progress: ExerciseProgress
}

/**
 * Linha da maior carga de cada dia de treino. Um ponto por treino, igualmente espaçados;
 * passe o mouse (ou o foco) num ponto para ver o dia, a carga e as repetições.
 */
export function ProgressChart({ progress }: ProgressChartProps) {
  const { points } = progress
  const { bottom, top } = axisRange(points.map((point) => point.weight))
  const ticks = [top, (top + bottom) / 2, bottom]
  const x = (index: number) => (points.length === 1 ? 50 : 4 + (index / (points.length - 1)) * 92)
  const y = (weight: number) => ((top - weight) / (top - bottom)) * 100
  const line = points.map((point, index) => `${x(index)},${y(point.weight)}`).join(' ')
  const area = `${x(0)},100 ${line} ${x(points.length - 1)},100`
  const last = points.at(-1)!

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-[auto_1fr] gap-x-2">
        {/* Eixo: topo, meio e base */}
        <div className="relative h-56 w-14 text-right text-xs text-muted-foreground tabular-nums" aria-hidden>
          {ticks.map((tick, index) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${index * 50}%` }}>
              {formatWeight(tick)}
            </span>
          ))}
        </div>

        <div className="relative h-56">
          {[0, 50, 100].map((position) => (
            <div key={position} className="absolute inset-x-0 border-t border-border" style={{ top: `${position}%` }} />
          ))}

          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            {points.length > 1 && (
              <>
                <polygon points={area} className="fill-primary/10" />
                <polyline
                  points={line}
                  className="fill-none stroke-primary"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
          </svg>

          {points.map((point, index) => {
            const isLast = index === points.length - 1
            const align = x(index) < 20 ? 'left-0' : x(index) > 80 ? 'right-0' : 'left-1/2 -translate-x-1/2'
            return (
              <div
                key={point.date}
                tabIndex={0}
                aria-label={`${formatDayShort(point.date)}: ${formatWeight(point.weight)}${point.reps ? ` × ${point.reps}` : ''}`}
                className="group absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full outline-none"
                style={{ left: `${x(index)}%`, top: `${y(point.weight)}%` }}
              >
                <span
                  className={cn(
                    'size-2.5 rounded-full bg-primary ring-2 ring-card transition-transform group-hover:scale-125 group-focus-visible:scale-125',
                    isLast && 'size-3',
                  )}
                />
                {/* Valor do último ponto, sempre à mostra */}
                {isLast && (
                  <span className="absolute right-full bottom-full mr-0.5 mb-0.5 text-xs font-medium whitespace-nowrap tabular-nums group-hover:invisible group-focus-visible:invisible">
                    {formatWeight(point.weight)}
                  </span>
                )}
                <div
                  className={cn(
                    'pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md group-hover:block group-focus-visible:block',
                    align,
                  )}
                >
                  <p className="mb-0.5 font-medium">{formatDayShort(point.date)}</p>
                  <p className="tabular-nums">
                    {formatWeight(point.weight)}
                    {point.reps ? <span className="text-muted-foreground"> × {point.reps} rep</span> : null}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div />
        <div className="flex justify-between pt-1 text-xs text-muted-foreground tabular-nums" aria-hidden>
          <span>{formatDayShort(points[0].date)}</span>
          {points.length > 1 && <span>{formatDayShort(last.date)}</span>}
        </div>
      </div>
    </div>
  )
}
