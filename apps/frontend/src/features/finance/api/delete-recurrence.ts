import { api } from '@/lib/api-client'

/** Para uma recorrência (DELETE /recurrences/:id). Os lançamentos já gerados continuam. */
export async function deleteRecurrence(id: string) {
  await api.delete(`/recurrences/${id}`)
}
