import { parseWorkout } from '@/features/fitness/api/workout-response'
import type { Workout } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Nova série no fim do exercício, copiando a última (POST /workouts/:id/exercises/:exerciseId/sets). */
export async function addWorkoutSet(workoutId: string, exerciseId: string): Promise<Workout> {
  return parseWorkout((await api.post(`/workouts/${workoutId}/exercises/${exerciseId}/sets`)).data)
}
