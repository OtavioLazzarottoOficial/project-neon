import { z } from 'zod'
import { type Workout, workoutSchema } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Treinos de um mês ("2026-12") ou de um dia ("2026-12-29"), do mais novo para o mais antigo (GET /workouts). */
export async function getWorkouts(params: { month: string } | { date: string }): Promise<Workout[]> {
  const response = await api.get('/workouts', { params })
  return z.object({ workouts: z.array(workoutSchema) }).parse(response.data).workouts
}

/** Busca da URL do histórico: `?month=2026-12` (sem ele, o mês atual). */
export const historySearchSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
})
