import { parseWorkout } from '@/features/fitness/api/workout-response'
import type { Workout } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Termina o treino (PATCH /workouts/:id/finish); num treino já terminado, só troca as observações. */
export async function finishWorkout(id: string, notes: string | null): Promise<Workout> {
  return parseWorkout((await api.patch(`/workouts/${id}/finish`, { notes })).data)
}
