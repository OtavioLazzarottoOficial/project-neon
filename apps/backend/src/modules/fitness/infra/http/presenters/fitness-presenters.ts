import { toDayString } from '@/core/date/day';
import { ExerciseProgress } from '@/modules/fitness/domain/application/usecases/workouts';
import { Exercise } from '@/modules/fitness/domain/enterprise/entities/exercise';
import { ExerciseKind } from '@/modules/fitness/domain/enterprise/entities/exercise-kind';
import { Workout } from '@/modules/fitness/domain/enterprise/entities/workout';
import { WorkoutPlan } from '@/modules/fitness/domain/enterprise/entities/workout-plan';

export class ExercisePresenter {
  static toHTTP(exercise: Exercise) {
    return {
      id: exercise.id.toString(),
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      kind: exercise.kind,
      videoUrl: exercise.videoUrl,
    };
  }
}

export class WorkoutPlanPresenter {
  static toHTTP(plan: WorkoutPlan) {
    return {
      id: plan.id.toString(),
      name: plan.name,
      weekdays: plan.weekdays,
      exercises: plan.exercises,
    };
  }
}

export class WorkoutPresenter {
  static toHTTP(workout: Workout) {
    const sets = workout.exercises.flatMap((exercise) =>
      exercise.sets.map((set) => ({ ...set, strength: exercise.kind === ExerciseKind.STRENGTH })),
    );
    const done = sets.filter((set) => set.done);

    return {
      id: workout.id.toString(),
      planId: workout.planId?.toString() ?? null,
      name: workout.name,
      date: toDayString(workout.date),
      startedAt: workout.startedAt,
      finishedAt: workout.finishedAt,
      inProgress: workout.inProgress,
      notes: workout.notes,
      exercises: workout.exercises,
      summary: {
        setsDone: done.length,
        setsTotal: sets.length,
        /** Soma de repetições × carga das séries feitas, em gramas. */
        volume: done.reduce((sum, set) => sum + (set.strength ? (set.reps ?? 0) * (set.weight ?? 0) : 0), 0),
      },
    };
  }
}

export class ExerciseProgressPresenter {
  static toHTTP(progress: ExerciseProgress) {
    return {
      exerciseId: progress.exerciseId,
      name: progress.name,
      points: progress.points.map((point) => ({ date: toDayString(point.date), weight: point.weight, reps: point.reps })),
    };
  }
}
