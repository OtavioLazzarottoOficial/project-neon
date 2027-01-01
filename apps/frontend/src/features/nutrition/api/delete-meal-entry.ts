import { api } from '@/lib/api-client'

/** Tira o alimento da refeição (DELETE /meal-entries/:id). */
export async function deleteMealEntry(id: string): Promise<void> {
  await api.delete(`/meal-entries/${id}`)
}
