import { z } from 'zod'
import { type Workout, workoutSchema } from '@/features/fitness/types'

/** As rotas de treino respondem `{ workout }`. */
export function parseWorkout(data: unknown): Workout {
  return z.object({ workout: workoutSchema }).parse(data).workout
}
