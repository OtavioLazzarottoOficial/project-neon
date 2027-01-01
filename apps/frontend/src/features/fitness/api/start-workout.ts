import { AxiosError } from 'axios'
import { parseWorkout } from '@/features/fitness/api/workout-response'
import { api } from '@/lib/api-client'

/**
 * Começa um treino da ficha no dia (POST /workouts) e devolve o id do treino.
 * Se já houver um em andamento, devolve o id dele (o backend responde 409 com `workoutId`).
 */
export async function startWorkout(planId: string, date: string): Promise<{ id: string; alreadyStarted: boolean }> {
  try {
    const response = await api.post('/workouts', { planId, date })
    return { id: parseWorkout(response.data).id, alreadyStarted: false }
  } catch (error) {
    const workoutId = error instanceof AxiosError && error.response?.status === 409 ? error.response.data?.workoutId : undefined
    if (typeof workoutId === 'string') return { id: workoutId, alreadyStarted: true }
    throw error
  }
}
