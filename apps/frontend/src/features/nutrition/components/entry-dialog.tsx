import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { deleteMealEntry } from '@/features/nutrition/api/delete-meal-entry'
import { updateMealEntry } from '@/features/nutrition/api/update-meal-entry'
import { QuantityForm } from '@/features/nutrition/components/quantity-form'
import type { Food, Meal, MealEntry } from '@/features/nutrition/types'
import { formatKcal } from '@/features/nutrition/utils/nutrients'
import { getApiErrorMessage } from '@/lib/api-client'

interface EntryDialogProps {
  entry: MealEntry | null
  /** Para oferecer a porção do alimento, se ele ainda estiver na lista. */
  food: Food | undefined
  onOpenChange: (open: boolean) => void
  onChanged: () => Promise<void> | void
}

/** Um alimento já registrado: trocar a quantidade ou a refeição, ou tirar. */
export function EntryDialog({ entry, food, onOpenChange, onChanged }: EntryDialogProps) {
  const [pending, setPending] = useState(false)

  async function run(action: () => Promise<unknown>, message: string) {
    setPending(true)
    try {
      await action()
      await onChanged()
      toast.success(message)
      onOpenChange(false)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={entry !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {entry && (
          <>
            <DialogHeader>
              <DialogTitle>{entry.name}</DialogTitle>
              <DialogDescription>{formatKcal(entry.per100g.calories)} em 100 g.</DialogDescription>
            </DialogHeader>
            <QuantityForm
              key={entry.id}
              per100g={entry.per100g}
              serving={food?.serving ?? null}
              initialGrams={entry.grams}
              initialMeal={entry.meal}
              submitLabel="Salvar"
              pending={pending}
              onSubmit={(data: { grams: number; meal: Meal }) =>
                void run(() => updateMealEntry(entry.id, data), 'Registro atualizado.')
              }
              extra={
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={pending}
                  onClick={() => void run(() => deleteMealEntry(entry.id), `${entry.name} tirado da refeição.`)}
                >
                  <Trash2 />
                  Tirar
                </Button>
              }
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
