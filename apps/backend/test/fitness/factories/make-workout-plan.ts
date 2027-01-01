import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { PlanExerciseData, PlanSet, WorkoutPlan, WorkoutPlanProps } from '@/modules/fitness/domain/enterprise/entities/workout-plan';

/** `count` séries iguais (padrão: 10 repetições com 40 kg). */
export function makePlanSets(count: number, reps = 10, weight: number | null = 40_000): PlanSet[] {
  return Array.from({ length: count }, () => ({ reps, weight }));
}

export function makePlanExercise(override: Partial<PlanExerciseData> = {}): PlanExerciseData {
  return {
    exerciseId: null,
    name: 'Supino reto',
    kind: 'STRENGTH',
    sets: makePlanSets(3),
    restSeconds: 60,
    durationSeconds: null,
    distanceMeters: null,
    ...override,
  };
}

export function makeWorkoutPlan(
  override: Partial<Omit<WorkoutPlanProps, 'exercises'>> & { exercises?: PlanExerciseData[] } = {},
  id?: UniqueEntityID,
) {
  return WorkoutPlan.create(
    {
      userId: new UniqueEntityID(),
      name: 'Treino A',
      weekdays: [1, 4],
      exercises: [makePlanExercise()],
      ...override,
    },
    id,
  );
}
