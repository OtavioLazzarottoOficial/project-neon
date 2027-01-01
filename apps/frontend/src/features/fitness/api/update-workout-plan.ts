import type { WorkoutPlanData } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Edita a ficha (PUT /workout-plans/:id): a lista de exercícios vem inteira, na ordem. */
export async function updateWorkoutPlan(id: string, data: WorkoutPlanData) {
  await api.put(`/workout-plans/${id}`, data)
}
