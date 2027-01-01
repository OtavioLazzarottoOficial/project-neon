import { api } from '@/lib/api-client'

/** Apaga a ficha (DELETE /workout-plans/:id). Os treinos feitos com ela ficam no histórico. */
export async function deleteWorkoutPlan(id: string) {
  await api.delete(`/workout-plans/${id}`)
}
