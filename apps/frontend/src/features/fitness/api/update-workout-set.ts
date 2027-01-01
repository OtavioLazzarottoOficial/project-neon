import { parseWorkout } from '@/features/fitness/api/workout-response'
import type { Workout, WorkoutSetValues } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Muda uma série (PATCH /workouts/:id/sets/:setId): só os campos enviados. Devolve o treino atualizado. */
export async function updateWorkoutSet(workoutId: string, setId: string, values: WorkoutSetValues): Promise<Workout> {
  return parseWorkout((await api.patch(`/workouts/${workoutId}/sets/${setId}`, values)).data)
}
