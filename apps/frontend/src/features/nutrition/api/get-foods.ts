import { z } from 'zod'
import { type Food, foodSchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** Lista de alimentos do usuário, por nome (GET /foods); no primeiro acesso vem a lista da TACO. */
export async function getFoods(): Promise<Food[]> {
  const response = await api.get('/foods')
  return z.object({ foods: z.array(foodSchema) }).parse(response.data).foods
}
