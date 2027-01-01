import { AlertTriangle, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { GoalBar } from '@/features/nutrition/components/goal-bar'
import type { NutritionGoals, Nutrients } from '@/features/nutrition/types'
import { formatGrams, formatKcal, MACROS } from '@/features/nutrition/utils/nutrients'

interface DaySummaryCardProps {
  totals: Nutrients
  goals: NutritionGoals
  onEditGoals: () => void
}

/** Calorias e macros do dia, com as metas. */
export function DaySummaryCard({ totals, goals, onEditGoals }: DaySummaryCardProps) {
  const calorieGoal = goals.calories
  const over = calorieGoal !== null && totals.calories > calorieGoal

  return (
    <Card>
      <CardHeader>
        <CardTitle>Calorias</CardTitle>
        <CardDescription className={over ? 'flex items-center gap-1.5 text-foreground' : undefined}>
          {calorieGoal === null ? (
            'Sem meta'
          ) : over ? (
            <>
              <AlertTriangle aria-hidden className="size-3.5 text-warning" />
              Passou {formatKcal(totals.calories - calorieGoal)} da meta
            </>
          ) : (
            `Restam ${formatKcal(calorieGoal - totals.calories)}`
          )}
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" onClick={onEditGoals}>
            <Target />
            Metas
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2">
          <p className="flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tabular-nums">{formatKcal(totals.calories)}</span>
            {calorieGoal !== null && <span className="text-sm text-muted-foreground">de {formatKcal(calorieGoal)}</span>}
          </p>
          {calorieGoal !== null && <GoalBar value={totals.calories} goal={calorieGoal} label="Calorias" kind="limit" />}
        </div>

        <dl className="grid grid-cols-3 gap-3">
          {MACROS.map((macro) => {
            const goal = goals[macro.key]
            return (
              <div key={macro.key} className="grid gap-1.5">
                <dt className="text-xs text-muted-foreground">{macro.label}</dt>
                <dd className="grid text-sm font-medium tabular-nums">
                  {formatGrams(totals[macro.key])}
                  {goal !== null && <span className="text-xs font-normal text-muted-foreground">de {goal} g</span>}
                </dd>
                {goal !== null && <GoalBar value={totals[macro.key]} goal={goal} label={macro.label} />}
              </div>
            )
          })}
        </dl>
      </CardContent>
    </Card>
  )
}
