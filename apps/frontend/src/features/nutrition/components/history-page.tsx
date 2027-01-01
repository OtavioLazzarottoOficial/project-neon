import { Link } from '@tanstack/react-router'
import { AlertTriangle, ChevronRight } from 'lucide-react'
import { StatTile } from '@/components/stat-tile'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { WeekNavigator } from '@/components/week-navigator'
import type { HistoryDay } from '@/features/nutrition/api/get-nutrition-history'
import { WeekCaloriesChart } from '@/features/nutrition/components/week-calories-chart'
import type { NutritionGoals } from '@/features/nutrition/types'
import { formatGrams, formatKcal, formatMl } from '@/features/nutrition/utils/nutrients'
import { formatDayLong } from '@/utils/day'

interface HistoryPageProps {
  /** Segunda-feira da semana. */
  week: string
  days: HistoryDay[]
  goals: NutritionGoals
  today: string
  onWeekChange: (week: string) => void
}

const average = (values: number[]) => (values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length)
const daysLabel = (count: number) => (count === 1 ? 'em 1 dia' : `em ${count} dias`)

/** A semana da alimentação: médias, as calorias de cada dia com a meta e a lista dos dias. */
export function HistoryPage({ week, days, goals, today, onWeekChange }: HistoryPageProps) {
  // Médias só dos dias com registro, para um dia esquecido não puxar a média para baixo
  const logged = days.filter((day) => day.entries > 0)
  const withWater = days.filter((day) => day.waterMl > 0)
  const withinGoal = goals.calories === null ? 0 : logged.filter((day) => day.calories <= goals.calories!).length

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Histórico</h1>
          <p className="text-muted-foreground">Como foi a semana, de segunda a domingo.</p>
        </div>
        <WeekNavigator week={week} onChange={onWeekChange} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Calorias por dia" hint={logged.length > 0 ? `média ${daysLabel(logged.length)}` : 'nada registrado'}>
          {logged.length > 0 ? formatKcal(average(logged.map((day) => day.calories))) : '—'}
        </StatTile>
        <StatTile
          label="Dentro da meta"
          hint={goals.calories === null ? 'sem meta de calorias' : `até ${formatKcal(goals.calories)}`}
          tone={logged.length > 0 && withinGoal === logged.length ? 'positive' : undefined}
        >
          {goals.calories === null || logged.length === 0 ? '—' : `${withinGoal} de ${logged.length} dias`}
        </StatTile>
        <StatTile label="Proteína por dia" hint={goals.protein !== null ? `meta ${goals.protein} g` : undefined}>
          {logged.length > 0 ? formatGrams(Math.round(average(logged.map((day) => day.protein)) * 10) / 10) : '—'}
        </StatTile>
        <StatTile label="Água por dia" hint={goals.waterMl !== null ? `meta ${formatMl(goals.waterMl)}` : withWater.length > 0 ? `média ${daysLabel(withWater.length)}` : undefined}>
          {withWater.length > 0 ? formatMl(Math.round(average(withWater.map((day) => day.waterMl)) / 10) * 10) : '—'}
        </StatTile>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Calorias de cada dia</CardTitle>
          <CardDescription>Passe o mouse numa coluna para ver as macros.</CardDescription>
        </CardHeader>
        <CardContent>
          <WeekCaloriesChart days={days} goal={goals.calories} today={today} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dia a dia</CardTitle>
          <CardDescription>Toque num dia para abrir o diário dele.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="-mx-2 grid">
            {days.map((day) => {
              const future = day.date > today
              const over = goals.calories !== null && day.calories > goals.calories
              return (
                <li key={day.date}>
                  <Link
                    to="/nutrition"
                    search={{ date: day.date === today ? undefined : day.date }}
                    className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium first-letter:uppercase">
                        {formatDayLong(day.date)}
                        {day.date === today && <span className="ml-2 text-xs font-normal text-muted-foreground">hoje</span>}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {future
                          ? 'Ainda não chegou'
                          : day.entries === 0
                            ? `Nada registrado${day.waterMl > 0 ? ` · água ${formatMl(day.waterMl)}` : ''}`
                            : `P ${formatGrams(day.protein)} · C ${formatGrams(day.carbs)} · G ${formatGrams(day.fat)} · água ${formatMl(day.waterMl)}`}
                      </p>
                    </div>
                    {day.entries > 0 && (
                      <span className="flex items-center gap-1.5 font-medium tabular-nums">
                        {over && <AlertTriangle aria-label="Acima da meta" className="size-3.5 text-warning" />}
                        {formatKcal(day.calories)}
                      </span>
                    )}
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
