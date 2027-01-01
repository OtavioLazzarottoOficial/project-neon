import { CircleCheck, Droplets, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { addWaterIntake } from '@/features/nutrition/api/add-water-intake'
import { deleteWaterIntake } from '@/features/nutrition/api/delete-water-intake'
import { GoalBar } from '@/features/nutrition/components/goal-bar'
import type { NutritionDay } from '@/features/nutrition/types'
import { formatMl } from '@/features/nutrition/utils/nutrients'
import { getApiErrorMessage } from '@/lib/api-client'

const QUICK = [250, 500] as const

interface WaterCardProps {
  date: string
  water: NutritionDay['water']
  goalMl: number | null
  onChanged: () => Promise<void> | void
}

/** Água do dia: botões rápidos, desfazer o último e a meta. */
export function WaterCard({ date, water, goalMl, onChanged }: WaterCardProps) {
  const [pending, setPending] = useState(false)
  const last = water.intakes.at(-1)
  const reached = goalMl !== null && water.totalMl >= goalMl

  async function run(action: () => Promise<unknown>) {
    setPending(true)
    try {
      await action()
      await onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Droplets className="size-4 text-primary" />
          Água
        </CardTitle>
        <CardDescription>
          {goalMl === null ? 'Sem meta' : reached ? 'Meta do dia batida' : `Faltam ${formatMl(goalMl - water.totalMl)}`}
        </CardDescription>
        {last && (
          <CardAction>
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => void run(() => deleteWaterIntake(last.id))}>
              <Undo2 />
              Desfazer {formatMl(last.ml)}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="grid gap-3">
        <p className="flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold tabular-nums">{formatMl(water.totalMl)}</span>
          {goalMl !== null && <span className="text-sm text-muted-foreground">de {formatMl(goalMl)}</span>}
          {reached && <CircleCheck aria-label="Meta batida" className="size-4 self-center text-positive" />}
        </p>
        {goalMl !== null && <GoalBar value={water.totalMl} goal={goalMl} label="Água" />}
        <div className="flex gap-2">
          {QUICK.map((ml) => (
            <Button key={ml} variant="outline" className="flex-1" disabled={pending} onClick={() => void run(() => addWaterIntake({ date, ml }))}>
              + {formatMl(ml)}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
