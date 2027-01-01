import { ExerciseKind } from '@/modules/fitness/domain/enterprise/entities/exercise-kind';

/** Grupo muscular do exercício. CARDIO é o grupo dos exercícios por tempo e distância. */
export const MuscleGroup = {
  CHEST: 'CHEST',
  BACK: 'BACK',
  SHOULDERS: 'SHOULDERS',
  BICEPS: 'BICEPS',
  TRICEPS: 'TRICEPS',
  FOREARMS: 'FOREARMS',
  QUADRICEPS: 'QUADRICEPS',
  HAMSTRINGS: 'HAMSTRINGS',
  GLUTES: 'GLUTES',
  CALVES: 'CALVES',
  ABS: 'ABS',
  FULL_BODY: 'FULL_BODY',
  CARDIO: 'CARDIO',
} as const;

export type MuscleGroup = (typeof MuscleGroup)[keyof typeof MuscleGroup];

export const MUSCLE_GROUPS = Object.values(MuscleGroup) as [MuscleGroup, ...MuscleGroup[]];

/** Exercício de cardio (tempo e distância) ou com carga (séries, repetições e peso). */
export function kindOf(group: MuscleGroup): ExerciseKind {
  return group === MuscleGroup.CARDIO ? ExerciseKind.CARDIO : ExerciseKind.STRENGTH;
}
