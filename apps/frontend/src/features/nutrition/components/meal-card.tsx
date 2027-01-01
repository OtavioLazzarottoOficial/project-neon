import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Meal, MealEntry } from '@/features/nutrition/types'
import { mealLabel } from '@/features/nutrition/utils/labels'
import { formatGrams, formatKcal } from '@/features/nutrition/utils/nutrients'

interface MealCardProps {
  meal: Meal
  entries: MealEntry[]
  onAdd: () => void
  onOpenEntry: (entry: MealEntry) => void
}

/** Uma refeição do dia: o que foi comido e o total, com o botão de adicionar. */
export function MealCard({ meal, entries, onAdd, onOpenEntry }: MealCardProps) {
  const calories = entries.reduce((total, entry) => total + entry.calories, 0)
  const protein = entries.reduce((total, entry) => total + entry.protein, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mealLabel(meal)}</CardTitle>
        <CardDescription className="tabular-nums">
          {entries.length === 0 ? 'Nada registrado' : `${formatKcal(calories)} · ${formatGrams(Math.round(protein * 10) / 10)} de proteína`}
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" onClick={onAdd} aria-label={`Adicionar ao ${mealLabel(meal).toLowerCase()}`}>
            <Plus />
            Adicionar
          </Button>
        </CardAction>
      </CardHeader>
      {entries.length > 0 && (
        <CardContent>
          <ul className="-mx-2 grid">
            {entries.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onOpenEntry(entry)}
                  className="flex w-full items-baseline justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="min-w-0 truncate">
                    {entry.name}
                    <span className="ml-2 text-xs text-muted-foreground tabular-nums">{entry.grams} g</span>
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{formatKcal(entry.calories)}</span>
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      )}
    </Card>
  )
}
