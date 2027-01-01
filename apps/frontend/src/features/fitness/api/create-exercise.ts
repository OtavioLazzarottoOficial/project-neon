import { type Exercise, type ExerciseData, exerciseSchema } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Novo exercício na lista (POST /exercises). Nome repetido: 409; link que não é do YouTube: 400. */
export async function createExercise(data: ExerciseData): Promise<Exercise> {
  const response = await api.post('/exercises', data)
  return exerciseSchema.parse(response.data.exercise)
}
