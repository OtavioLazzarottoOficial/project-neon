import { z } from 'zod'
import { type Exercise, exerciseSchema } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Lista de exercícios do usuário, por nome (GET /exercises); no primeiro acesso vem o catálogo padrão. */
export async function getExercises(): Promise<Exercise[]> {
  const response = await api.get('/exercises')
  return z.object({ exercises: z.array(exerciseSchema) }).parse(response.data).exercises
}
