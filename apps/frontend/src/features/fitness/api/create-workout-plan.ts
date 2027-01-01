import type { WorkoutPlanData } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Cria uma ficha (POST /workout-plans). Nome repetido: 409. */
export async function createWorkoutPlan(data: WorkoutPlanData) {
  await api.post('/workout-plans', data)
}
