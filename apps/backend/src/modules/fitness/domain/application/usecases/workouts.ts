import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { WorkoutPlansRepository } from '@/modules/fitness/domain/application/repositories/workout-plans-repository';
import { WorkoutsRepository } from '@/modules/fitness/domain/application/repositories/workouts-repository';
import { WorkoutInProgressError } from '@/modules/fitness/domain/application/usecases/errors/workout-in-progress-error';
import { ExerciseKind } from '@/modules/fitness/domain/enterprise/entities/exercise-kind';
import { Workout, WorkoutExercise, WorkoutSet, WorkoutSetValues } from '@/modules/fitness/domain/enterprise/entities/workout';

const newId = () => new UniqueEntityID().toString();

/** Nome do exercício para comparar entre treinos: sem espaços nas pontas e em minúsculas. */
export const nameKey = (name: string) => name.trim().toLocaleLowerCase('pt-BR');

/** Chave do exercício entre treinos: o item da lista ou, sem ele, o nome. */
export const exerciseKey = ({ exerciseId, name }: { exerciseId: string | null; name: string }) =>
  exerciseId ? `id:${exerciseId}` : `name:${nameKey(name)}`;

/**
 * Começa um treino a partir da ficha: copia os exercícios e já cria as séries da ficha, cada uma com as suas
 * repetições e com a carga da mesma série da última vez que o exercício foi feito (a 1ª da 1ª...); sem ela,
 * a carga da ficha. Só pode haver um treino em andamento por vez.
 */
@injectable()
export class StartWorkoutUseCase {
  constructor(
    private plansRepository: WorkoutPlansRepository,
    private workoutsRepository: WorkoutsRepository,
  ) {}

  async execute({
    userId,
    planId,
    date,
  }: {
    userId: string;
    planId: string;
    date: Date;
  }): Promise<Either<ResourceNotFoundError | WorkoutInProgressError, { workout: Workout }>> {
    const plan = await this.plansRepository.findById(planId);
    if (!plan || !plan.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    const inProgress = await this.workoutsRepository.findInProgress(userId);
    if (inProgress) return left(new WorkoutInProgressError(inProgress.id.toString()));

    const strength = plan.exercises.filter((item) => item.kind === ExerciseKind.STRENGTH);
    const lastWeights =
      strength.length > 0
        ? await this.workoutsRepository.findLastWeights(userId, strength)
        : new Map<string, (number | null)[]>();

    const exercises: WorkoutExercise[] = plan.exercises.map((item) => {
      const sets: WorkoutSet[] =
        item.kind === ExerciseKind.CARDIO
          ? [{ id: newId(), reps: null, weight: null, durationSeconds: item.durationSeconds, distanceMeters: item.distanceMeters, done: false }]
          : item.sets.map((set, index) => ({
              id: newId(),
              reps: set.reps,
              weight: lastWeights.get(exerciseKey(item))?.[index] ?? set.weight,
              durationSeconds: null,
              distanceMeters: null,
              done: false,
            }));
      return { id: newId(), exerciseId: item.exerciseId, name: item.name, kind: item.kind, restSeconds: item.restSeconds, sets };
    });

    const workout = Workout.create({
      userId: new UniqueEntityID(userId),
      planId: plan.id,
      name: plan.name,
      date,
      startedAt: new Date(),
      exercises,
    });
    await this.workoutsRepository.create(workout);

    return right({ workout });
  }
}

/** Busca um treino do próprio usuário (de outro: 404). */
async function findOwnWorkout(repository: WorkoutsRepository, userId: string, workoutId: string) {
  const workout = await repository.findById(workoutId);
  return workout && workout.isOwnedBy(userId) ? workout : null;
}

@injectable()
export class GetWorkoutUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({ userId, workoutId }: { userId: string; workoutId: string }): Promise<Either<ResourceNotFoundError, { workout: Workout }>> {
    const workout = await findOwnWorkout(this.workoutsRepository, userId, workoutId);
    return workout ? right({ workout }) : left(new ResourceNotFoundError());
  }
}

@injectable()
export class GetWorkoutInProgressUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({ userId }: { userId: string }): Promise<Either<never, { workout: Workout | null }>> {
    return right({ workout: await this.workoutsRepository.findInProgress(userId) });
  }
}

@injectable()
export class FetchWorkoutsUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({ userId, from, to }: { userId: string; from: Date; to: Date }): Promise<Either<never, { workouts: Workout[] }>> {
    return right({ workouts: await this.workoutsRepository.findManyByUserIdBetween(userId, from, to) });
  }
}

@injectable()
export class UpdateWorkoutSetUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({
    userId,
    workoutId,
    setId,
    values,
  }: {
    userId: string;
    workoutId: string;
    setId: string;
    /** Só os campos enviados mudam. */
    values: Partial<WorkoutSetValues>;
  }): Promise<Either<ResourceNotFoundError, { workout: Workout }>> {
    const workout = await findOwnWorkout(this.workoutsRepository, userId, workoutId);
    const set = workout?.updateSet(setId, values);
    if (!workout || !set) return left(new ResourceNotFoundError());

    await this.workoutsRepository.saveSet(set);
    return right({ workout });
  }
}

@injectable()
export class AddWorkoutSetUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({
    userId,
    workoutId,
    exerciseId,
  }: {
    userId: string;
    workoutId: string;
    exerciseId: string;
  }): Promise<Either<ResourceNotFoundError, { workout: Workout }>> {
    const workout = await findOwnWorkout(this.workoutsRepository, userId, workoutId);
    const added = workout?.addSet(exerciseId);
    if (!workout || !added) return left(new ResourceNotFoundError());

    await this.workoutsRepository.createSet(added.exerciseId, added.set, added.position);
    return right({ workout });
  }
}

@injectable()
export class RemoveWorkoutSetUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({
    userId,
    workoutId,
    setId,
  }: {
    userId: string;
    workoutId: string;
    setId: string;
  }): Promise<Either<ResourceNotFoundError, { workout: Workout }>> {
    const workout = await findOwnWorkout(this.workoutsRepository, userId, workoutId);
    if (!workout || !workout.removeSet(setId)) return left(new ResourceNotFoundError());

    await this.workoutsRepository.deleteSet(setId);
    return right({ workout });
  }
}

@injectable()
export class FinishWorkoutUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({
    userId,
    workoutId,
    notes,
  }: {
    userId: string;
    workoutId: string;
    notes: string | null;
  }): Promise<Either<ResourceNotFoundError, { workout: Workout }>> {
    const workout = await findOwnWorkout(this.workoutsRepository, userId, workoutId);
    if (!workout) return left(new ResourceNotFoundError());

    workout.finish(notes);
    await this.workoutsRepository.save(workout);
    return right({ workout });
  }
}

@injectable()
export class DeleteWorkoutUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({ userId, workoutId }: { userId: string; workoutId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const workout = await findOwnWorkout(this.workoutsRepository, userId, workoutId);
    if (!workout) return left(new ResourceNotFoundError());

    await this.workoutsRepository.delete(workout);
    return right(null);
  }
}

export interface ExerciseProgress {
  /** Exercício da lista (null nos treinos sem ele). */
  exerciseId: string | null;
  /** Nome como foi escrito da última vez. */
  name: string;
  /** Um ponto por dia de treino: a maior carga do dia (gramas) e as repetições dessa série. */
  points: { date: Date; weight: number; reps: number | null }[];
}

/** Evolução da carga: a maior carga de cada exercício em cada dia de treino. */
@injectable()
export class GetWorkoutProgressUseCase {
  constructor(private workoutsRepository: WorkoutsRepository) {}

  async execute({ userId }: { userId: string }): Promise<Either<never, { exercises: ExerciseProgress[] }>> {
    const sets = await this.workoutsRepository.findStrengthSets(userId);
    const byExercise = new Map<string, ExerciseProgress>();

    for (const set of sets) {
      const key = exerciseKey(set);
      const progress = byExercise.get(key) ?? { exerciseId: set.exerciseId, name: set.name, points: [] };
      progress.name = set.name;
      const last = progress.points.at(-1);
      if (last && last.date.getTime() === set.date.getTime()) {
        if (set.weight > last.weight) Object.assign(last, { weight: set.weight, reps: set.reps });
      } else {
        progress.points.push({ date: set.date, weight: set.weight, reps: set.reps });
      }
      byExercise.set(key, progress);
    }

    const exercises = [...byExercise.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    return right({ exercises });
  }
}
