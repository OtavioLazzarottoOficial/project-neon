import { type NutritionGoals, nutritionGoalsSchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** Salva as metas do dia, todas juntas (PUT /nutrition-goals); null tira a meta. */
export async function setNutritionGoals(goals: NutritionGoals): Promise<NutritionGoals> {
  const response = await api.put('/nutrition-goals', goals)
  return nutritionGoalsSchema.parse(response.data.goals)
}
