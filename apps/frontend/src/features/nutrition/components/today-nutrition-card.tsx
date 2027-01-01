import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Droplets } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { GoalBar } from '@/features/nutrition/components/goal-bar'
import type { NutritionDay } from '@/features/nutrition/types'
import { formatGrams, formatKcal, formatMl } from '@/features/nutrition/utils/nutrients'

/** Alimentação na tela Hoje: calorias e proteína do dia, a água e o atalho para o diário. */
export function TodayNutritionCard({ day }: { day: NutritionDay }) {
  const { totals, goals, water } = day
  const meals = new Set(day.entries.map((entry) => entry.meal)).size

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alimentação</CardTitle>
        <CardDescription>
          {day.entries.length === 0 ? 'Nada registrado hoje.' : meals === 1 ? '1 refeição registrada.' : `${meals} refeições registradas.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2">
          <p className="flex items-baseline justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Calorias</span>
            <span className="tabular-nums">
              <span className="font-medium">{formatKcal(totals.calories)}</span>
              {goals.calories !== null && <span className="text-muted-foreground"> de {formatKcal(goals.calories)}</span>}
            </span>
          </p>
          {goals.calories !== null && <GoalBar value={totals.calories} goal={goals.calories} label="Calorias" kind="limit" />}
        </div>
        <div className="grid gap-2">
          <p className="flex items-baseline justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Proteína</span>
            <span className="tabular-nums">
              <span className="font-medium">{formatGrams(totals.protein)}</span>
              {goals.protein !== null && <span className="text-muted-foreground"> de {goals.protein} g</span>}
            </span>
          </p>
          {goals.protein !== null && <GoalBar value={totals.protein} goal={goals.protein} label="Proteína" />}
        </div>
        <div className="grid gap-2">
          <p className="flex items-baseline justify-between gap-2 text-sm">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Droplets aria-hidden className="size-3.5 text-primary" />
              Água
            </span>
            <span className="tabular-nums">
              <span className="font-medium">{formatMl(water.totalMl)}</span>
              {goals.waterMl !== null && <span className="text-muted-foreground"> de {formatMl(goals.waterMl)}</span>}
            </span>
          </p>
          {goals.waterMl !== null && <GoalBar value={water.totalMl} goal={goals.waterMl} label="Água" />}
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/nutrition">
            {day.entries.length === 0 ? 'Registrar refeição' : 'Ver diário'}
            <ArrowUpRight />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
