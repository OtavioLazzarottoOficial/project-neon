import { api } from '@/lib/api-client'

export interface UpdateRecurrenceData {
  categoryId: string
  accountId: string
  description: string
  amount: number
  /** Dia do mês (1 a 31). */
  day: number
}

/** Muda os próximos lançamentos de uma recorrência (PUT /recurrences/:id). Os já gerados não mudam. */
export async function updateRecurrence(id: string, data: UpdateRecurrenceData) {
  await api.put(`/recurrences/${id}`, data)
}
