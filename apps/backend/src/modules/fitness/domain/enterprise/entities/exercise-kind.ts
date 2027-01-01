/** Exercício com carga (séries, repetições e peso) ou cardio (tempo e distância). */
export const ExerciseKind = {
  STRENGTH: 'STRENGTH',
  CARDIO: 'CARDIO',
} as const;

export type ExerciseKind = (typeof ExerciseKind)[keyof typeof ExerciseKind];

export const EXERCISE_KINDS = [ExerciseKind.STRENGTH, ExerciseKind.CARDIO] as const;
