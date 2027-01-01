import { z } from 'zod'
import { type Recurrence, recurrenceSchema } from '@/features/finance/types'
import { api } from '@/lib/api-client'

/** Recorrências do usuário (GET /recurrences): despesas antes, depois por dia do mês. */
export async function getRecurrences(): Promise<Recurrence[]> {
  const response = await api.get('/recurrences')
  return z.object({ recurrences: z.array(recurrenceSchema) }).parse(response.data).recurrences
}
