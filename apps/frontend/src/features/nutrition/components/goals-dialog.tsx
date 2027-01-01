import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { setNutritionGoals } from '@/features/nutrition/api/set-nutrition-goals'
import type { NutritionGoals } from '@/features/nutrition/types'
import { formatKcal } from '@/features/nutrition/utils/nutrients'
import { getApiErrorMessage } from '@/lib/api-client'

type GoalKey = keyof NutritionGoals

const FIELDS: { key: GoalKey; label: string; unit: string; max: number }[] = [
  { key: 'calories', label: 'Calorias', unit: 'kcal', max: 10_000 },
  { key: 'protein', label: 'Proteína', unit: 'g', max: 1000 },
  { key: 'carbs', label: 'Carboidrato', unit: 'g', max: 2000 },
  { key: 'fat', label: 'Gordura', unit: 'g', max: 1000 },
  { key: 'waterMl', label: 'Água', unit: 'ml', max: 10_000 },
]

interface GoalsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  goals: NutritionGoals
  onSaved: () => Promise<void> | void
}

/** Metas do dia. Campo vazio = sem meta. */
export function GoalsDialog({ open, onOpenChange, goals, onSaved }: GoalsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Metas do dia</DialogTitle>
          <DialogDescription>Valem para todos os dias. Deixe vazio o que não quiser acompanhar.</DialogDescription>
        </DialogHeader>
        {open && <GoalsForm goals={goals} onSaved={onSaved} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function GoalsForm({ goals, onSaved, onDone }: { goals: NutritionGoals; onSaved: () => Promise<void> | void; onDone: () => void }) {
  const [values, setValues] = useState<Record<GoalKey, string>>(() => {
    const entries = FIELDS.map(({ key }) => [key, goals[key]?.toString() ?? ''])
    return Object.fromEntries(entries) as Record<GoalKey, string>
  })
  const [errors, setErrors] = useState<Partial<Record<GoalKey, string>>>({})
  const [pending, setPending] = useState(false)

  const number = (key: GoalKey) => (/^\d+$/.test(values[key].trim()) ? Number(values[key].trim()) : null)
  const protein = number('protein') ?? 0
  const carbs = number('carbs') ?? 0
  const fat = number('fat') ?? 0
  const fromMacros = protein * 4 + carbs * 4 + fat * 9

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const found: Partial<Record<GoalKey, string>> = {}
    for (const field of FIELDS) {
      const text = values[field.key].trim()
      const value = number(field.key)
      if (text && (value === null || value < 1 || value > field.max)) found[field.key] = `Use um número inteiro de 1 a ${field.max}.`
    }
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setPending(true)
    try {
      const body = Object.fromEntries(FIELDS.map(({ key }) => [key, number(key)])) as NutritionGoals
      await setNutritionGoals(body)
      await onSaved()
      toast.success('Metas salvas.')
      onDone()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        <div className="grid grid-cols-2 gap-3">
          {FIELDS.map((field) => (
            <Field key={field.key} data-invalid={errors[field.key] !== undefined} className="gap-1.5">
              <FieldLabel htmlFor={`goal-${field.key}`}>{field.label}</FieldLabel>
              <div className="relative">
                <Input
                  id={`goal-${field.key}`}
                  value={values[field.key]}
                  onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                  inputMode="numeric"
                  placeholder="Sem meta"
                  className="pr-12 text-right tabular-nums"
                  aria-invalid={errors[field.key] !== undefined}
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
                  {field.unit}
                </span>
              </div>
              {errors[field.key] && <FieldError className="text-xs">{errors[field.key]}</FieldError>}
            </Field>
          ))}
        </div>
        {fromMacros > 0 && (
          <FieldDescription>As metas de macros somam cerca de {formatKcal(fromMacros)} (4 kcal por grama de proteína e carboidrato, 9 de gordura).</FieldDescription>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={pending}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={pending}>
            {pending ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}
