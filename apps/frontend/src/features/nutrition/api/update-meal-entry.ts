import { type Meal, type MealEntry, mealEntrySchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** Troca a quantidade ou a refeição (PATCH /meal-entries/:id, só os campos enviados). */
export async function updateMealEntry(id: string, data: { meal?: Meal; grams?: number }): Promise<MealEntry> {
  const response = await api.patch(`/meal-entries/${id}`, data)
  return mealEntrySchema.parse(response.data.entry)
}
