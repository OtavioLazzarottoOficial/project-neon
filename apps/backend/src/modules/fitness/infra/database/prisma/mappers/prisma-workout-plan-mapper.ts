import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { WorkoutPlan } from '@/modules/fitness/domain/enterprise/entities/workout-plan';
import { PlanExercise as PrismaPlanExercise, PlanSet as PrismaPlanSet, Prisma, WorkoutPlan as PrismaWorkoutPlan } from '@/generated/prisma/client';

export type PrismaWorkoutPlanWithExercises = PrismaWorkoutPlan & {
  exercises: (PrismaPlanExercise & { exercise: { name: string } | null; sets: PrismaPlanSet[] })[];
};

/** Busca da ficha com os exercícios e as séries na ordem, e o nome atual de cada exercício na lista. */
export const workoutPlanInclude = {
  exercises: {
    orderBy: { position: 'asc' },
    include: { exercise: { select: { name: true } }, sets: { orderBy: { position: 'asc' } } },
  },
} satisfies Prisma.WorkoutPlanInclude;

export class PrismaWorkoutPlanMapper {
  static toDomain(raw: PrismaWorkoutPlanWithExercises) {
    return WorkoutPlan.create(
      {
        userId: new UniqueEntityID(raw.userId),
        name: raw.name,
        weekdays: raw.weekdays,
        exercises: raw.exercises.map((exercise) => ({
          id: exercise.id,
          exerciseId: exercise.exerciseId,
          // Renomeado na lista: a ficha mostra o nome novo
          name: exercise.exercise?.name ?? exercise.name,
          kind: exercise.kind,
          sets: exercise.sets.map((set) => ({ reps: set.reps, weight: set.weight })),
          restSeconds: exercise.restSeconds,
          durationSeconds: exercise.durationSeconds,
          distanceMeters: exercise.distanceMeters,
        })),
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(plan: WorkoutPlan): Prisma.WorkoutPlanUncheckedCreateInput {
    return {
      id: plan.id.toString(),
      userId: plan.userId.toString(),
      name: plan.name,
      weekdays: plan.weekdays,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    };
  }

  static exercisesToPrisma(plan: WorkoutPlan): Prisma.PlanExerciseCreateManyInput[] {
    return plan.exercises.map(({ sets: _sets, ...exercise }, position) => ({ ...exercise, planId: plan.id.toString(), position }));
  }

  static setsToPrisma(plan: WorkoutPlan): Prisma.PlanSetCreateManyInput[] {
    return plan.exercises.flatMap((exercise) =>
      exercise.sets.map((set, position) => ({ planExerciseId: exercise.id, position, reps: set.reps, weight: set.weight })),
    );
  }
}
