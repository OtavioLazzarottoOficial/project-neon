import { type Food, type FoodData, foodSchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** Edita o alimento (PUT /foods/:id). O que já foi registrado nas refeições não muda. */
export async function updateFood(id: string, data: FoodData): Promise<Food> {
  const response = await api.put(`/foods/${id}`, data)
  return foodSchema.parse(response.data.food)
}
