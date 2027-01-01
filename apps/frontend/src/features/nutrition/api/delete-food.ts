import { api } from '@/lib/api-client'

/** Apaga o alimento da lista (DELETE /foods/:id); os registros das refeições ficam. */
export async function deleteFood(id: string): Promise<void> {
  await api.delete(`/foods/${id}`)
}
