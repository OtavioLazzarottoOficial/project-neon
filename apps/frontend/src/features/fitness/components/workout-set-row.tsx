import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ExerciseKind, WorkoutSet, WorkoutSetValues } from '@/features/fitness/types'
import { parseDecimalInput, parseIntegerInput, toDecimalInput } from '@/features/fitness/utils/units'
import { cn } from '@/lib/utils'

/** Os dois números de cada tipo de exercício: campo, unidade da tela e conversão. */
const FIELDS = {
  STRENGTH: [
    { key: 'reps', label: 'Repetições', suffix: 'rep', unit: 0 },
    { key: 'weight', label: 'Carga', suffix: 'kg', unit: 1000 },
  ],
  CARDIO: [
    { key: 'durationSeconds', label: 'Tempo', suffix: 'min', unit: 60 },
    { key: 'distanceMeters', label: 'Distância', suffix: 'km', unit: 1000 },
  ],
} as const

type FieldKey = (typeof FIELDS)[ExerciseKind][number]['key']

const toInput = (value: number | null, unit: number) => (value === null ? '' : unit === 0 ? String(value) : toDecimalInput(value, unit))
const fromInput = (input: string, unit: number) => (unit === 0 ? parseIntegerInput(input) : parseDecimalInput(input, unit))

interface WorkoutSetRowProps {
  set: WorkoutSet
  index: number
  kind: ExerciseKind
  exerciseName: string
  /** Pode tirar a série (não é a única do exercício). */
  removable: boolean
  onChange: (values: WorkoutSetValues) => void
  onRemove: () => void
}

/** Uma série: os números feitos (editáveis) e o botão de marcar como feita. */
export function WorkoutSetRow({ set, index, kind, exerciseName, removable, onChange, onRemove }: WorkoutSetRowProps) {
  const fields = FIELDS[kind]
  const [inputs, setInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, toInput(set[field.key], field.unit)])),
  )

  /** Valores dos campos já convertidos; null se algum estiver inválido. */
  function parsed() {
    const values: Partial<Record<FieldKey, number | null>> = {}
    for (const field of fields) {
      const value = fromInput(inputs[field.key], field.unit)
      if (value === undefined) {
        toast.error(`${field.label} inválida na série ${index + 1}. Use só números, como 42,5.`)
        return null
      }
      values[field.key] = value
    }
    return values
  }

  function saveField(key: FieldKey, unit: number) {
    const value = fromInput(inputs[key], unit)
    if (value === undefined) {
      // Volta ao último valor salvo
      setInputs((current) => ({ ...current, [key]: toInput(set[key], unit) }))
      return
    }
    if (value !== set[key]) onChange({ [key]: value })
  }

  function toggleDone() {
    const values = parsed()
    if (values) onChange({ ...values, done: !set.done })
  }

  const label = `série ${index + 1} de ${exerciseName}`

  return (
    <li
      className={cn(
        'grid grid-cols-[1.75rem_1fr_1fr_auto] items-center gap-2 rounded-lg px-1 py-1 transition-colors',
        set.done && 'bg-positive/10',
      )}
    >
      <span className={cn('text-center text-sm font-medium text-muted-foreground tabular-nums', set.done && 'text-positive')}>
        {index + 1}
      </span>
      {fields.map((field) => (
        <div key={field.key} className="relative">
          <Input
            value={inputs[field.key]}
            onChange={(event) => setInputs((current) => ({ ...current, [field.key]: event.target.value }))}
            onBlur={() => saveField(field.key, field.unit)}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
            inputMode={field.unit === 0 ? 'numeric' : 'decimal'}
            placeholder="—"
            aria-label={`${field.label} da ${label}`}
            className="h-9 pr-10 text-center tabular-nums"
          />
          <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">
            {field.suffix}
          </span>
        </div>
      ))}
      <div className="flex items-center">
        <Button
          type="button"
          size="icon"
          variant={set.done ? 'default' : 'outline'}
          className={cn('size-9 rounded-full', set.done && 'bg-positive text-positive-foreground hover:bg-positive/90')}
          aria-pressed={set.done}
          aria-label={set.done ? `Desmarcar a ${label}` : `Marcar a ${label} como feita`}
          onClick={toggleDone}
        >
          <Check />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="ml-0.5 text-muted-foreground hover:text-destructive"
          aria-label={`Tirar a ${label}`}
          disabled={!removable}
          onClick={onRemove}
        >
          <X />
        </Button>
      </div>
    </li>
  )
}
