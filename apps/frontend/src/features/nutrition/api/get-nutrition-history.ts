import { z } from 'zod'
import { nutrientsSchema, type NutritionGoals, nutritionGoalsSchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** ?week= na URL do histórico (a segunda-feira); sem ela, a semana atual. */
export const historySearchSchema = z.object({ week: z.iso.date().optional().catch(undefined) })

export const historyDaySchema = nutrientsSchema.extend({
  date: z.string(),
  /** Alimentos registrados no dia (0 = sem registro). */
  entries: z.number(),
  waterMl: z.number(),
})
export type HistoryDay = z.infer<typeof historyDaySchema>

/** Totais de cada dia do período (GET /nutrition/history?from=&to=, até 31 dias) e as metas. */
export async function getNutritionHistory(from: string, to: string): Promise<{ days: HistoryDay[]; goals: NutritionGoals }> {
  const response = await api.get('/nutrition/history', { params: { from, to } })
  return z.object({ days: z.array(historyDaySchema), goals: nutritionGoalsSchema }).parse(response.data)
}
