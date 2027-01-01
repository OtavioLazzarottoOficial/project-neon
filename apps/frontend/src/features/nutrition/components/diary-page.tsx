import { Plus } from 'lucide-react'
import { useState } from 'react'
import { DayNavigator } from '@/components/day-navigator'
import { Button } from '@/components/ui/button'
import { AddFoodDialog } from '@/features/nutrition/components/add-food-dialog'
import { DaySummaryCard } from '@/features/nutrition/components/day-summary-card'
import { EntryDialog } from '@/features/nutrition/components/entry-dialog'
import { GoalsDialog } from '@/features/nutrition/components/goals-dialog'
import { MealCard } from '@/features/nutrition/components/meal-card'
import { WaterCard } from '@/features/nutrition/components/water-card'
import type { Food, Meal, MealEntry, NutritionDay } from '@/features/nutrition/types'
import { MEALS, mealForHour } from '@/features/nutrition/utils/labels'

interface DiaryPageProps {
  day: NutritionDay
  foods: Food[]
  onDateChange: (date: string) => void
  /** Recarrega o dia depois de uma mudança. */
  onChanged: () => Promise<void> | void
}

/** Diário do dia: calorias e macros com as metas, água e as quatro refeições. */
export function DiaryPage({ day, foods: initialFoods, onDateChange, onChanged }: DiaryPageProps) {
  // A lista ganha os alimentos criados no modal, sem esperar recarregar
  const [foods, setFoods] = useState(initialFoods)
  const [adding, setAdding] = useState<Meal | null>(null)
  const [opened, setOpened] = useState<MealEntry | null>(null)
  const [goalsOpen, setGoalsOpen] = useState(false)

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DayNavigator date={day.date} onChange={onDateChange} />
        <Button onClick={() => setAdding(mealForHour(new Date().getHours()))}>
          <Plus />
          Adicionar alimento
        </Button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="grid gap-4 lg:order-2">
          <DaySummaryCard totals={day.totals} goals={day.goals} onEditGoals={() => setGoalsOpen(true)} />
          <WaterCard date={day.date} water={day.water} goalMl={day.goals.waterMl} onChanged={onChanged} />
        </div>
        <div className="grid gap-4 lg:order-1">
          {MEALS.map((meal) => (
            <MealCard
              key={meal.value}
              meal={meal.value}
              entries={day.entries.filter((entry) => entry.meal === meal.value)}
              onAdd={() => setAdding(meal.value)}
              onOpenEntry={setOpened}
            />
          ))}
        </div>
      </div>

      <AddFoodDialog
        meal={adding}
        onOpenChange={(open) => !open && setAdding(null)}
        date={day.date}
        foods={foods}
        onFoodCreated={(food) => setFoods((current) => [...current, food].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')))}
        onAdded={async (meal) => {
          setAdding(meal)
          await onChanged()
        }}
      />
      <EntryDialog
        entry={opened}
        food={foods.find((food) => food.id === opened?.foodId)}
        onOpenChange={(open) => !open && setOpened(null)}
        onChanged={onChanged}
      />
      <GoalsDialog open={goalsOpen} onOpenChange={setGoalsOpen} goals={day.goals} onSaved={onChanged} />
    </div>
  )
}
