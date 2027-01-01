import { type Meal, type MealEntry, mealEntrySchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** Registra um alimento numa refeição (POST /meal-entries), copiando os valores dele. */
export async function addMealEntry(data: { date: string; meal: Meal; foodId: string; grams: number }): Promise<MealEntry> {
  const response = await api.post('/meal-entries', data)
  return mealEntrySchema.parse(response.data.entry)
}
