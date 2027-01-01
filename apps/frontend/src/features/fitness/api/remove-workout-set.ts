import { parseWorkout } from '@/features/fitness/api/workout-response'
import type { Workout } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Tira uma série (DELETE /workouts/:id/sets/:setId). */
export async function removeWorkoutSet(workoutId: string, setId: string): Promise<Workout> {
  return parseWorkout((await api.delete(`/workouts/${workoutId}/sets/${setId}`)).data)
}
