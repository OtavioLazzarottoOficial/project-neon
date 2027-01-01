import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ExercisesRepository } from '@/modules/fitness/domain/application/repositories/exercises-repository';
import { WorkoutPlansRepository } from '@/modules/fitness/domain/application/repositories/workout-plans-repository';
import { InvalidExerciseError } from '@/modules/fitness/domain/application/usecases/errors/invalid-exercise-error';
import { WorkoutPlanAlreadyExistsError } from '@/modules/fitness/domain/application/usecases/errors/workout-plan-already-exists-error';
import { PlanExerciseData, WorkoutPlan } from '@/modules/fitness/domain/enterprise/entities/workout-plan';

export interface WorkoutPlanData {
  name: string;
  weekdays: number[];
  exercises: PlanExerciseData[];
}

/**
 * Confere os exercícios da ficha que vêm da lista: precisam ser do usuário e do mesmo tipo (carga ou cardio).
 * Devolve a lista com o nome atual de cada um, ou null se algum não serve.
 */
async function withListExercises(
  repository: ExercisesRepository,
  userId: string,
  exercises: PlanExerciseData[],
): Promise<PlanExerciseData[] | null> {
  const ids = [...new Set(exercises.flatMap((item) => (item.exerciseId ? [item.exerciseId] : [])))];
  if (ids.length === 0) return exercises;

  const found = new Map((await repository.findManyByIds(userId, ids)).map((item) => [item.id.toString(), item]));
  const result: PlanExerciseData[] = [];
  for (const item of exercises) {
    if (!item.exerciseId) {
      result.push(item);
      continue;
    }
    const exercise = found.get(item.exerciseId);
    if (!exercise || exercise.kind !== item.kind) return null;
    result.push({ ...item, name: exercise.name });
  }
  return result;
}

@injectable()
export class FetchWorkoutPlansUseCase {
  constructor(private plansRepository: WorkoutPlansRepository) {}

  async execute({ userId }: { userId: string }): Promise<Either<never, { plans: WorkoutPlan[] }>> {
    return right({ plans: await this.plansRepository.findManyByUserId(userId) });
  }
}

@injectable()
export class CreateWorkoutPlanUseCase {
  constructor(
    private plansRepository: WorkoutPlansRepository,
    private exercisesRepository: ExercisesRepository,
  ) {}

  async execute({
    userId,
    ...data
  }: WorkoutPlanData & { userId: string }): Promise<
    Either<WorkoutPlanAlreadyExistsError | InvalidExerciseError, { plan: WorkoutPlan }>
  > {
    if (await this.plansRepository.findByName(userId, data.name)) return left(new WorkoutPlanAlreadyExistsError());

    const exercises = await withListExercises(this.exercisesRepository, userId, data.exercises);
    if (!exercises) return left(new InvalidExerciseError());

    const plan = WorkoutPlan.create({ userId: new UniqueEntityID(userId), ...data, exercises });
    await this.plansRepository.create(plan);
    return right({ plan });
  }
}

@injectable()
export class EditWorkoutPlanUseCase {
  constructor(
    private plansRepository: WorkoutPlansRepository,
    private exercisesRepository: ExercisesRepository,
  ) {}

  async execute({
    userId,
    planId,
    ...data
  }: WorkoutPlanData & { userId: string; planId: string }): Promise<
    Either<ResourceNotFoundError | WorkoutPlanAlreadyExistsError | InvalidExerciseError, { plan: WorkoutPlan }>
  > {
    const plan = await this.plansRepository.findById(planId);
    // Ficha de outro usuário é tratada como inexistente
    if (!plan || !plan.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    const sameName = await this.plansRepository.findByName(userId, data.name);
    if (sameName && !sameName.id.equals(plan.id)) return left(new WorkoutPlanAlreadyExistsError());

    const listed = await withListExercises(this.exercisesRepository, userId, data.exercises);
    if (!listed) return left(new InvalidExerciseError());

    // Exercício com id que não é desta ficha vira um exercício novo
    const ownIds = new Set(plan.exercises.map((exercise) => exercise.id));
    const exercises = listed.map((exercise) =>
      exercise.id && ownIds.has(exercise.id) ? exercise : { ...exercise, id: undefined },
    );

    plan.update({ ...data, exercises });
    await this.plansRepository.save(plan);
    return right({ plan });
  }
}

/** Apaga a ficha; os treinos feitos com ela continuam no histórico. */
@injectable()
export class DeleteWorkoutPlanUseCase {
  constructor(private plansRepository: WorkoutPlansRepository) {}

  async execute({ userId, planId }: { userId: string; planId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const plan = await this.plansRepository.findById(planId);
    if (!plan || !plan.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    await this.plansRepository.delete(plan);
    return right(null);
  }
}
