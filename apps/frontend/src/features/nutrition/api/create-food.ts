import { type Food, type FoodData, foodSchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** Cria um alimento (POST /foods). Nome repetido responde 409. */
export async function createFood(data: FoodData): Promise<Food> {
  const response = await api.post('/foods', data)
  return foodSchema.parse(response.data.food)
}
