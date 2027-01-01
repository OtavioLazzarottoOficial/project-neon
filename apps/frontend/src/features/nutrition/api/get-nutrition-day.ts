import { z } from 'zod'
import { type NutritionDay, nutritionDaySchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** ?date= na URL do diário; sem ela, hoje. */
export const nutritionSearchSchema = z.object({ date: z.iso.date().optional().catch(undefined) })

/** O dia (GET /nutrition?date=): refeições, totais, água e metas. */
export async function getNutritionDay(date: string): Promise<NutritionDay> {
  const response = await api.get('/nutrition', { params: { date } })
  return nutritionDaySchema.parse(response.data)
}
