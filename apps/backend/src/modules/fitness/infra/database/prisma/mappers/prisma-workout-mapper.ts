import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Workout } from '@/modules/fitness/domain/enterprise/entities/workout';
import {
  Prisma,
  Workout as PrismaWorkout,
  WorkoutExercise as PrismaWorkoutExercise,
  WorkoutSet as PrismaWorkoutSet,
} from '@/generated/prisma/client';

export type PrismaWorkoutFull = PrismaWorkout & { exercises: (PrismaWorkoutExercise & { sets: PrismaWorkoutSet[] })[] };

/** Busca do treino com exercícios e séries na ordem. */
export const workoutInclude = {
  exercises: { orderBy: { position: 'asc' }, include: { sets: { orderBy: { position: 'asc' } } } },
} satisfies Prisma.WorkoutInclude;

export class PrismaWorkoutMapper {
  static toDomain(raw: PrismaWorkoutFull) {
    return Workout.create(
      {
        userId: new UniqueEntityID(raw.userId),
        planId: raw.planId ? new UniqueEntityID(raw.planId) : null,
        name: raw.name,
        date: raw.date,
        startedAt: raw.startedAt,
        finishedAt: raw.finishedAt,
        notes: raw.notes,
        exercises: raw.exercises.map((exercise) => ({
          id: exercise.id,
          exerciseId: exercise.exerciseId,
          name: exercise.name,
          kind: exercise.kind,
          restSeconds: exercise.restSeconds,
          sets: exercise.sets.map((set) => ({
            id: set.id,
            reps: set.reps,
            weight: set.weight,
            durationSeconds: set.durationSeconds,
            distanceMeters: set.distanceMeters,
            done: set.done,
          })),
        })),
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(workout: Workout): Prisma.WorkoutUncheckedCreateInput {
    return {
      id: workout.id.toString(),
      userId: workout.userId.toString(),
      planId: workout.planId?.toString() ?? null,
      name: workout.name,
      date: workout.date,
      startedAt: workout.startedAt,
      finishedAt: workout.finishedAt,
      notes: workout.notes,
      createdAt: workout.createdAt,
      updatedAt: workout.updatedAt,
    };
  }

  static exercisesToPrisma(workout: Workout): Prisma.WorkoutExerciseCreateManyInput[] {
    return workout.exercises.map(({ sets: _sets, ...exercise }, position) => ({
      ...exercise,
      workoutId: workout.id.toString(),
      position,
    }));
  }

  static setsToPrisma(workout: Workout): Prisma.WorkoutSetCreateManyInput[] {
    return workout.exercises.flatMap((exercise) =>
      exercise.sets.map((set, position) => ({ ...set, exerciseId: exercise.id, position })),
    );
  }
}
