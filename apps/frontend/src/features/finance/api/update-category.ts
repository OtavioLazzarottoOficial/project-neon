import type { CategoryColor } from '@/features/finance/types'
import { api } from '@/lib/api-client'

export interface UpdateCategoryData {
  name: string
  color: CategoryColor
  /** Limite por mês em centavos; null tira o limite. Fica de fora em receitas. */
  monthlyBudget?: number | null
}

/** Muda nome, cor e limite de uma categoria (PUT /categories/:id). O tipo não muda. */
export async function updateCategory(id: string, data: UpdateCategoryData) {
  await api.put(`/categories/${id}`, data)
}
