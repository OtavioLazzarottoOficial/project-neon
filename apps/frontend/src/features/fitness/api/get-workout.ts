import { parseWorkout } from '@/features/fitness/api/workout-response'
import type { Workout } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Um treino com exercícios e séries (GET /workouts/:id). */
export async function getWorkout(id: string): Promise<Workout> {
  return parseWorkout((await api.get(`/workouts/${id}`)).data)
}
