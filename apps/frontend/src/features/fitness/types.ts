import { z } from 'zod'

/** Tipos das respostas do backend usados só na academia. Cargas em gramas, tempo em segundos, distância em metros. */

export const exerciseKindSchema = z.enum(['STRENGTH', 'CARDIO'])
export type ExerciseKind = z.infer<typeof exerciseKindSchema>

export const muscleGroupSchema = z.enum([
  'CHEST',
  'BACK',
  'SHOULDERS',
  'BICEPS',
  'TRICEPS',
  'FOREARMS',
  'QUADRICEPS',
  'HAMSTRINGS',
  'GLUTES',
  'CALVES',
  'ABS',
  'FULL_BODY',
  'CARDIO',
])
export type MuscleGroup = z.infer<typeof muscleGroupSchema>

/** Exercício da lista do usuário (catálogo padrão + os que ele criou). */
export const exerciseSchema = z.object({
  id: z.string(),
  name: z.string(),
  muscleGroup: muscleGroupSchema,
  kind: exerciseKindSchema,
  /** https://www.youtube.com/watch?v=ID ou null. */
  videoUrl: z.string().nullable(),
})

export type Exercise = z.infer<typeof exerciseSchema>

/** Corpo de criar e editar exercício da lista. */
export type ExerciseData = Pick<Exercise, 'name' | 'muscleGroup' | 'videoUrl'>

/** Série planejada: repetições e carga sugerida (em gramas; null = sem carga). */
export const planSetSchema = z.object({
  reps: z.number(),
  weight: z.number().nullable(),
})

export type PlanSet = z.infer<typeof planSetSchema>

export const planExerciseSchema = z.object({
  id: z.string(),
  /** Exercício da lista (null se foi apagado dela ou se a ficha é antiga). */
  exerciseId: z.string().nullable(),
  name: z.string(),
  kind: exerciseKindSchema,
  /** Com carga: as séries em ordem, cada uma com as suas repetições e carga. Cardio: vazio. */
  sets: z.array(planSetSchema),
  restSeconds: z.number().nullable(),
  durationSeconds: z.number().nullable(),
  distanceMeters: z.number().nullable(),
})

export type PlanExercise = z.infer<typeof planExerciseSchema>

export const workoutPlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Dias da semana (0 = domingo ... 6 = sábado); vazio = sem dia fixo. */
  weekdays: z.array(z.number()),
  exercises: z.array(planExerciseSchema),
})

export type WorkoutPlan = z.infer<typeof workoutPlanSchema>

/** Corpo de criar e editar ficha. */
export type WorkoutPlanData = Pick<WorkoutPlan, 'name' | 'weekdays'> & {
  exercises: (Omit<PlanExercise, 'id'> & { id?: string })[]
}

export const workoutSetSchema = z.object({
  id: z.string(),
  reps: z.number().nullable(),
  weight: z.number().nullable(),
  durationSeconds: z.number().nullable(),
  distanceMeters: z.number().nullable(),
  done: z.boolean(),
})

export type WorkoutSet = z.infer<typeof workoutSetSchema>
export type WorkoutSetValues = Partial<Omit<WorkoutSet, 'id'>>

export const workoutExerciseSchema = z.object({
  id: z.string(),
  exerciseId: z.string().nullable(),
  name: z.string(),
  kind: exerciseKindSchema,
  restSeconds: z.number().nullable(),
  sets: z.array(workoutSetSchema),
})

export type WorkoutExercise = z.infer<typeof workoutExerciseSchema>

export const workoutSchema = z.object({
  id: z.string(),
  /** Ficha de origem (null se ela foi apagada). */
  planId: z.string().nullable(),
  name: z.string(),
  date: z.string(),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  inProgress: z.boolean(),
  notes: z.string().nullable(),
  exercises: z.array(workoutExerciseSchema),
  summary: z.object({
    setsDone: z.number(),
    setsTotal: z.number(),
    /** Repetições × carga das séries feitas, em gramas. */
    volume: z.number(),
  }),
})

export type Workout = z.infer<typeof workoutSchema>

export const exerciseProgressSchema = z.object({
  exerciseId: z.string().nullable(),
  name: z.string(),
  /** Um ponto por dia de treino: a maior carga do dia e as repetições dessa série. */
  points: z.array(z.object({ date: z.string(), weight: z.number(), reps: z.number().nullable() })),
})

export type ExerciseProgress = z.infer<typeof exerciseProgressSchema>
