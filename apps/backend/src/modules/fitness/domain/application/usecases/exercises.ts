import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ExercisesRepository } from '@/modules/fitness/domain/application/repositories/exercises-repository';
import { ExerciseAlreadyExistsError } from '@/modules/fitness/domain/application/usecases/errors/exercise-already-exists-error';
import { ExerciseKindChangeError } from '@/modules/fitness/domain/application/usecases/errors/exercise-kind-change-error';
import { DEFAULT_EXERCISES } from '@/modules/fitness/domain/application/utils/default-exercises';
import { Exercise } from '@/modules/fitness/domain/enterprise/entities/exercise';
import { kindOf, MuscleGroup } from '@/modules/fitness/domain/enterprise/entities/muscle-group';

export interface ExerciseData {
  name: string;
  muscleGroup: MuscleGroup;
  videoUrl: string | null;
}

/** Lista de exercícios do usuário; no primeiro acesso, cria o catálogo padrão. */
@injectable()
export class FetchExercisesUseCase {
  constructor(private exercisesRepository: ExercisesRepository) {}

  async execute({ userId }: { userId: string }): Promise<Either<never, { exercises: Exercise[] }>> {
    const exercises = await this.exercisesRepository.findManyByUserId(userId);
    if (exercises.length > 0) return right({ exercises });

    const owner = new UniqueEntityID(userId);
    await this.exercisesRepository.createMany(DEFAULT_EXERCISES.map((item) => Exercise.create({ userId: owner, ...item })));
    return right({ exercises: await this.exercisesRepository.findManyByUserId(userId) });
  }
}

@injectable()
export class CreateExerciseUseCase {
  constructor(private exercisesRepository: ExercisesRepository) {}

  async execute({
    userId,
    ...data
  }: ExerciseData & { userId: string }): Promise<Either<ExerciseAlreadyExistsError, { exercise: Exercise }>> {
    if (await this.exercisesRepository.findByName(userId, data.name)) return left(new ExerciseAlreadyExistsError());

    const exercise = Exercise.create({ userId: new UniqueEntityID(userId), ...data });
    await this.exercisesRepository.create(exercise);
    return right({ exercise });
  }
}

@injectable()
export class EditExerciseUseCase {
  constructor(private exercisesRepository: ExercisesRepository) {}

  async execute({
    userId,
    exerciseId,
    ...data
  }: ExerciseData & { userId: string; exerciseId: string }): Promise<
    Either<ResourceNotFoundError | ExerciseAlreadyExistsError | ExerciseKindChangeError, { exercise: Exercise }>
  > {
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise || !exercise.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    if (kindOf(data.muscleGroup) !== exercise.kind) return left(new ExerciseKindChangeError());

    const sameName = await this.exercisesRepository.findByName(userId, data.name);
    if (sameName && !sameName.id.equals(exercise.id)) return left(new ExerciseAlreadyExistsError());

    exercise.update(data);
    await this.exercisesRepository.save(exercise);
    return right({ exercise });
  }
}

@injectable()
export class DeleteExerciseUseCase {
  constructor(private exercisesRepository: ExercisesRepository) {}

  async execute({ userId, exerciseId }: { userId: string; exerciseId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise || !exercise.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    await this.exercisesRepository.delete(exercise);
    return right(null);
  }
}
