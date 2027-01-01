import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Meal, Nutrients, Serving } from '@/features/nutrition/types'
import { MEALS } from '@/features/nutrition/utils/labels'
import { formatGrams, formatKcal, MACROS, parseDecimal, scaleNutrients, toDecimalInput } from '@/features/nutrition/utils/nutrients'
import { cn } from '@/lib/utils'

interface QuantityFormProps {
  /** Valores de 100 g do alimento. */
  per100g: Nutrients
  serving: Serving | null
  initialGrams?: number
  initialMeal: Meal
  submitLabel: string
  pending: boolean
  onSubmit: (data: { grams: number; meal: Meal }) => void
  /** Botões extras à esquerda (Voltar, Apagar). */
  extra?: React.ReactNode
}

type Unit = 'grams' | 'serving'

/** Quanto comeu (em gramas ou porções) e em qual refeição, com as calorias e macros já calculadas. */
export function QuantityForm({ per100g, serving, initialGrams, initialMeal, submitLabel, pending, onSubmit, extra }: QuantityFormProps) {
  // Com porção cadastrada, começa por porção (1 unidade), a não ser que a quantidade já exista em gramas
  const startBy: Unit = serving && initialGrams === undefined ? 'serving' : 'grams'
  const [unit, setUnit] = useState<Unit>(startBy)
  const [amount, setAmount] = useState(startBy === 'serving' ? '1' : String(initialGrams ?? 100))
  const [meal, setMeal] = useState<Meal>(initialMeal)
  const [error, setError] = useState<string>()

  const value = parseDecimal(amount)
  const grams = value === null ? null : Math.round(unit === 'serving' && serving ? value * serving.grams : value)
  const preview = grams !== null && grams > 0 ? scaleNutrients(per100g, grams) : null

  function changeUnit(next: Unit) {
    if (next === unit || !serving) return
    // Mantém a mesma quantidade ao trocar a unidade
    if (grams !== null && grams > 0) {
      setAmount(next === 'grams' ? String(grams) : toDecimalInput(Math.round((grams / serving.grams) * 10) / 10))
    }
    setUnit(next)
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    event.stopPropagation()
    if (grams === null || grams < 1 || grams > 5000) {
      setError('Informe uma quantidade entre 1 g e 5 kg.')
      return
    }
    setError(undefined)
    onSubmit({ grams, meal })
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <Field data-invalid={error !== undefined} className="gap-1.5">
          <FieldLabel htmlFor="entry-amount">Quantidade</FieldLabel>
          <Input
            id="entry-amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            className="text-right tabular-nums"
            aria-invalid={error !== undefined}
            autoFocus
            onFocus={(event) => event.target.select()}
          />
        </Field>
        {serving ? (
          <div role="radiogroup" aria-label="Unidade" className="flex h-9 rounded-lg border p-0.5">
            {(['grams', 'serving'] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={unit === option}
                onClick={() => changeUnit(option)}
                className={cn(
                  'rounded-md px-3 text-sm text-muted-foreground transition-colors',
                  unit === option && 'bg-primary text-primary-foreground',
                )}
              >
                {option === 'grams' ? 'g' : serving.name}
              </button>
            ))}
          </div>
        ) : (
          <span className="pb-2 text-sm text-muted-foreground">gramas</span>
        )}
      </div>
      {error && <FieldError className="-mt-2">{error}</FieldError>}

      <Field className="gap-1.5">
        <FieldLabel htmlFor="entry-meal">Refeição</FieldLabel>
        <Select value={meal} onValueChange={(next) => setMeal(next as Meal)}>
          <SelectTrigger id="entry-meal" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MEALS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <dl className="grid grid-cols-4 gap-2 rounded-xl bg-muted/60 p-3 text-center" aria-live="polite">
        <div>
          <dt className="text-xs text-muted-foreground">Calorias</dt>
          <dd className="font-semibold tabular-nums">{preview ? formatKcal(preview.calories) : '—'}</dd>
        </div>
        {MACROS.map((macro) => (
          <div key={macro.key}>
            <dt className="text-xs text-muted-foreground">{macro.label}</dt>
            <dd className="font-medium tabular-nums">{preview ? formatGrams(preview[macro.key]) : '—'}</dd>
          </div>
        ))}
      </dl>
      {unit === 'serving' && serving && grams !== null && grams > 0 && (
        <p className="-mt-2 text-xs text-muted-foreground">
          {toDecimalInput(value ?? 0)} {serving.name} = {grams} g
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <div className="flex gap-2">{extra}</div>
        <Button type="submit" disabled={pending}>
          {pending ? 'Salvando...' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
