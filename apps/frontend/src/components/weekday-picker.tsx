import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EVERY_DAY, WEEKDAYS, WORKDAYS } from '@/utils/weekdays'

interface WeekdayPickerProps {
  id?: string
  value: number[]
  onChange: (days: number[]) => void
  /** Nome do atalho que limpa os dias (nas tarefas, "Não repete"). */
  noneLabel?: string
}

// Segunda primeiro, como no calendário do dia a dia
const ORDER = [1, 2, 3, 4, 5, 6, 0]

/** Botões D S T Q Q S S para escolher dias da semana, com atalhos. */
export function WeekdayPicker({ id, value, onChange, noneLabel = 'Nenhum dia' }: WeekdayPickerProps) {
  const selected = new Set(value)
  const toggle = (day: number) =>
    onChange(selected.has(day) ? value.filter((item) => item !== day) : [...value, day].sort((a, b) => a - b))

  const presets = [
    { label: noneLabel, days: [] as number[] },
    { label: 'Todo dia', days: EVERY_DAY },
    { label: 'Dias úteis', days: WORKDAYS },
  ]

  return (
    <div className="grid gap-2">
      <div id={id} role="group" aria-label="Dias da semana" className="flex gap-1.5">
        {ORDER.map((day) => {
          const weekday = WEEKDAYS[day]
          const active = selected.has(day)
          return (
            <button
              key={day}
              type="button"
              aria-pressed={active}
              aria-label={weekday.name}
              title={weekday.name}
              onClick={() => toggle(day)}
              className={cn(
                'size-9 rounded-full border text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {weekday.letter}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => (
          <Button
            key={preset.label}
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground"
            onClick={() => onChange(preset.days)}
          >
            {preset.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
