import { z } from 'zod'
import { type Category, categorySchema } from '@/features/finance/types'
import { api } from '@/lib/api-client'

/** Categorias do usuário logado (GET /categories); na primeira vez o backend cria as padrão. */
export async function getCategories(): Promise<Category[]> {
  const response = await api.get('/categories')
  return z.object({ categories: z.array(categorySchema) }).parse(response.data).categories
}
