import { api } from '@/lib/api-client'

/** Apaga o treino, com as séries (DELETE /workouts/:id). */
export async function deleteWorkout(id: string) {
  await api.delete(`/workouts/${id}`)
}
