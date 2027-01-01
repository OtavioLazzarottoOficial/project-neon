import { api } from '@/lib/api-client'

/** Desfaz um registro de água (DELETE /water-intakes/:id). */
export async function deleteWaterIntake(id: string): Promise<void> {
  await api.delete(`/water-intakes/${id}`)
}
