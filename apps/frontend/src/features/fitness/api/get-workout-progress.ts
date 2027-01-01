import { z } from 'zod'
import { type ExerciseProgress, exerciseProgressSchema } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Evolução da carga de cada exercício, por nome (GET /workout-progress). */
export async function getWorkoutProgress(): Promise<ExerciseProgress[]> {
  const response = await api.get('/workout-progress')
  return z.object({ exercises: z.array(exerciseProgressSchema) }).parse(response.data).exercises
}

/** Busca da URL da evolução: `?exercise=Supino reto`. */
export const progressSearchSchema = z.object({
  exercise: z.string().optional().catch(undefined),
})
