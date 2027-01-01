import { type Exercise, type ExerciseData, exerciseSchema } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Edita o exercício (PUT /exercises/:id). Não muda entre cardio e carga (400). O nome novo vai para as fichas. */
export async function updateExercise(id: string, data: ExerciseData): Promise<Exercise> {
  const response = await api.put(`/exercises/${id}`, data)
  return exerciseSchema.parse(response.data.exercise)
}
