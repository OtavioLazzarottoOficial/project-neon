import { z } from 'zod'
import { type WorkoutPlan, workoutPlanSchema } from '@/features/fitness/types'
import { api } from '@/lib/api-client'

/** Fichas de treino do usuário, por nome (GET /workout-plans). */
export async function getWorkoutPlans(): Promise<WorkoutPlan[]> {
  const response = await api.get('/workout-plans')
  return z.object({ plans: z.array(workoutPlanSchema) }).parse(response.data).plans
}
