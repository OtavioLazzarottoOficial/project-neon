import { z } from 'zod'
import { type Workout, workoutSchema } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Treino em andamento, se houver (GET /workouts/current). */
export async function getCurrentWorkout(): Promise<Workout | null> {
  const response = await api.get('/workouts/current')
  return z.object({ workout: workoutSchema.nullable() }).parse(response.data).workout
}
