import type { TransactionType } from '@/features/finance/types'
import { api } from '@/lib/api-client'

export interface CreateRecurrenceData {
  type: TransactionType
  categoryId: string
  accountId: string
  description: string
  /** Valor de cada mês, em centavos. */
  amount: number
  /** Primeiro lançamento ("2026-12-29"); o dia dele vira o dia de todo mês. */
  startDate: string
}

/**
 * Cria uma recorrência mensal (POST /recurrences). Os meses do início até hoje já
 * viram lançamentos. Pode começar no máximo 12 meses atrás (400 em `errors.startDate`).
 */
export async function createRecurrence(data: CreateRecurrenceData) {
  await api.post('/recurrences', data)
}
