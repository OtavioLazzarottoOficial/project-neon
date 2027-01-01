import type { CategoryColor, TransactionType } from '@/features/finance/types'
import { api } from '@/lib/api-client'

export interface CreateCategoryData {
  name: string
  type: TransactionType
  color: CategoryColor
  /** Limite por mês em centavos, só em despesas; null = sem limite. */
  monthlyBudget: number | null
}

/** Cria uma categoria (POST /categories). 409: já existe uma com o mesmo nome e tipo. */
export async function createCategory(data: CreateCategoryData) {
  await api.post('/categories', data)
}
