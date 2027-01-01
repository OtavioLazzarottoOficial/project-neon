import { ArrowLeft, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { addMealEntry } from '@/features/nutrition/api/add-meal-entry'
import { FoodBrowser } from '@/features/nutrition/components/food-browser'
import { FoodFormDialog } from '@/features/nutrition/components/food-form-dialog'
import { QuantityForm } from '@/features/nutrition/components/quantity-form'
import type { Food, Meal } from '@/features/nutrition/types'
import { mealLabel } from '@/features/nutrition/utils/labels'
import { formatKcal } from '@/features/nutrition/utils/nutrients'
import { getApiErrorMessage } from '@/lib/api-client'

interface AddFoodDialogProps {
  /** Refeição em que vai entrar; null = fechado. */
  meal: Meal | null
  onOpenChange: (open: boolean) => void
  date: string
  foods: Food[]
  /** Alimento criado aqui mesmo (entra na lista). */
  onFoodCreated: (food: Food) => void
  /** Depois de cada alimento registrado, com a refeição usada (o modal continua aberto, já nela, para o próximo). */
  onAdded: (meal: Meal) => Promise<void> | void
}

/** Adicionar à refeição: escolhe o alimento na lista e diz quanto comeu. Dá para adicionar vários seguidos. */
export function AddFoodDialog({ meal, onOpenChange, date, foods, onFoodCreated, onAdded }: AddFoodDialogProps) {
  const [chosen, setChosen] = useState<Food | null>(null)
  const [creating, setCreating] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const open = meal !== null

  function close(value: boolean) {
    if (!value) setChosen(null)
    onOpenChange(value)
  }

  async function add(data: { grams: number; meal: Meal }) {
    if (!chosen) return
    setPending(true)
    try {
      const entry = await addMealEntry({ date, foodId: chosen.id, ...data })
      toast.success(`${entry.name} no ${mealLabel(entry.meal).toLowerCase()} (${formatKcal(entry.calories)}).`)
      setChosen(null)
      await onAdded(entry.meal)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      {/* Enquanto cria um alimento, este modal sai da frente (um modal por vez) */}
      <Dialog open={open && creating === null} onOpenChange={close}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{chosen ? chosen.name : `Adicionar ao ${meal ? mealLabel(meal).toLowerCase() : ''}`}</DialogTitle>
            <DialogDescription>
              {chosen ? `${formatKcal(chosen.calories)} em 100 g.` : 'Escolha da sua lista. Não achou? Crie um novo.'}
            </DialogDescription>
          </DialogHeader>
          {open && meal && chosen && (
            <QuantityForm
              key={chosen.id}
              per100g={chosen}
              serving={chosen.serving}
              initialMeal={meal}
              submitLabel="Adicionar"
              pending={pending}
              onSubmit={(data) => void add(data)}
              extra={
                <Button type="button" variant="outline" onClick={() => setChosen(null)}>
                  <ArrowLeft />
                  Voltar
                </Button>
              }
            />
          )}
          {open && !chosen && (
            <FoodBrowser
              foods={foods}
              onSelect={setChosen}
              autoFocus
              listClassName="max-h-[50svh] overflow-y-auto pr-1"
              footer={(query) => (
                <Button type="button" variant="outline" className="justify-start" onClick={() => setCreating(query)}>
                  <Plus />
                  {query ? `Criar “${query}”` : 'Criar alimento'}
                </Button>
              )}
            />
          )}
        </DialogContent>
      </Dialog>

      <FoodFormDialog
        open={creating !== null}
        onOpenChange={(value) => {
          if (!value) setCreating(null)
        }}
        defaultName={creating ?? ''}
        onSaved={(food) => {
          onFoodCreated(food)
          setCreating(null)
          setChosen(food)
        }}
      />
    </>
  )
}
