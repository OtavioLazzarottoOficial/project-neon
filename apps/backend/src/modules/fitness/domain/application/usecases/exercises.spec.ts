import { makePlanExercise, makePlanSets } from '@test/fitness/factories/make-workout-plan';
import { InMemoryExercisesRepository } from '@test/fitness/inMemory/repositories/in-memory-exercises-repository';
import { InMemoryWorkoutPlansRepository } from '@test/fitness/inMemory/repositories/in-memory-workout-plans-repository';
import { InMemoryWorkoutsRepository } from '@test/fitness/inMemory/repositories/in-memory-workouts-repository';
import { parseDay } from '@/core/date/day';
import { ExerciseKindChangeError } from '@/modules/fitness/domain/application/usecases/errors/exercise-kind-change-error';
import { InvalidExerciseError } from '@/modules/fitness/domain/application/usecases/errors/invalid-exercise-error';
import {
  CreateExerciseUseCase,
  EditExerciseUseCase,
  FetchExercisesUseCase,
} from '@/modules/fitness/domain/application/usecases/exercises';
import { CreateWorkoutPlanUseCase } from '@/modules/fitness/domain/application/usecases/workout-plans';
import { StartWorkoutUseCase, UpdateWorkoutSetUseCase } from '@/modules/fitness/domain/application/usecases/workouts';
import { DEFAULT_EXERCISES } from '@/modules/fitness/domain/application/utils/default-exercises';
import { normalizeYoutubeUrl } from '@/modules/fitness/domain/application/utils/youtube';

let exercises: InMemoryExercisesRepository;

async function createExercise(userId: string, name: string, muscleGroup: 'CHEST' | 'CARDIO' = 'CHEST') {
  const result = await new CreateExerciseUseCase(exercises).execute({ userId, name, muscleGroup, videoUrl: null });
  if (result.isLeft()) throw result.value;
  return result.value.exercise;
}

describe('Exercise list', () => {
  beforeEach(() => {
    exercises = new InMemoryExercisesRepository();
  });

  it('should create the default catalog only on the first fetch', async () => {
    const fetch = new FetchExercisesUseCase(exercises);

    const first = await fetch.execute({ userId: 'user-1' });
    await createExercise('user-1', 'Meu exercício');
    const second = await fetch.execute({ userId: 'user-1' });

    expect(first.value.exercises).toHaveLength(DEFAULT_EXERCISES.length);
    expect(second.value.exercises).toHaveLength(DEFAULT_EXERCISES.length + 1);
    expect(new Set(DEFAULT_EXERCISES.map((item) => item.name)).size).toBe(DEFAULT_EXERCISES.length);
  });

  it('should not turn a strength exercise into cardio', async () => {
    const exercise = await createExercise('user-1', 'Supino');
    const result = await new EditExerciseUseCase(exercises).execute({
      userId: 'user-1',
      exerciseId: exercise.id.toString(),
      name: 'Supino',
      muscleGroup: 'CARDIO',
      videoUrl: null,
    });

    expect(result.value).toBeInstanceOf(ExerciseKindChangeError);
  });

  it("should refuse a plan with another user's exercise or the wrong kind, and use the list name", async () => {
    const plans = new InMemoryWorkoutPlansRepository();
    const create = new CreateWorkoutPlanUseCase(plans, exercises);
    const own = await createExercise('user-1', 'Supino reto');
    const cardio = await createExercise('user-1', 'Esteira', 'CARDIO');
    const foreign = await createExercise('user-2', 'Remada');
    const input = (exerciseId: string, name = 'digitado') => ({
      userId: 'user-1',
      name: `Treino ${exerciseId}`,
      weekdays: [],
      exercises: [makePlanExercise({ exerciseId, name })],
    });

    expect((await create.execute(input(foreign.id.toString()))).value).toBeInstanceOf(InvalidExerciseError);
    expect((await create.execute(input(cardio.id.toString()))).value).toBeInstanceOf(InvalidExerciseError);

    const result = await create.execute(input(own.id.toString()));
    if (result.isLeft()) throw result.value;
    expect(result.value.plan.exercises[0]).toMatchObject({ exerciseId: own.id.toString(), name: 'Supino reto' });
  });

  it('should suggest the last weight of a list exercise even after it was renamed', async () => {
    const plans = new InMemoryWorkoutPlansRepository();
    const workouts = new InMemoryWorkoutsRepository();
    const exercise = await createExercise('user-1', 'Supino');
    const created = await new CreateWorkoutPlanUseCase(plans, exercises).execute({
      userId: 'user-1',
      name: 'A',
      weekdays: [],
      exercises: [makePlanExercise({ exerciseId: exercise.id.toString(), sets: makePlanSets(1) })],
    });
    if (created.isLeft()) throw created.value;
    const plan = created.value.plan;
    const start = new StartWorkoutUseCase(plans, workouts);

    const first = await start.execute({ userId: 'user-1', planId: plan.id.toString(), date: parseDay('2026-12-22') });
    if (first.isLeft()) throw first.value;
    const workout = first.value.workout;
    await new UpdateWorkoutSetUseCase(workouts).execute({
      userId: 'user-1',
      workoutId: workout.id.toString(),
      setId: workout.exercises[0].sets[0].id,
      values: { weight: 55_000, done: true },
    });
    workout.finish(null);
    // Renomeado na lista: a ficha passa a ter o nome novo, o treino antigo fica com o velho
    plan.exercises[0].name = 'Supino reto com barra';

    const next = await start.execute({ userId: 'user-1', planId: plan.id.toString(), date: parseDay('2026-12-29') });
    if (next.isLeft()) throw next.value;
    expect(next.value.workout.exercises[0]).toMatchObject({ name: 'Supino reto com barra', exerciseId: exercise.id.toString() });
    expect(next.value.workout.exercises[0].sets[0].weight).toBe(55_000);
  });
});

describe('normalizeYoutubeUrl', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=30s', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['  https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ  ', 'dQw4w9WgXcQ'],
  ])('should read %s', (input, id) => {
    expect(normalizeYoutubeUrl(input)).toBe(`https://www.youtube.com/watch?v=${id}`);
  });

  it.each(['https://vimeo.com/123', 'https://evil.com/?u=youtube.com/watch?v=dQw4w9WgXcQ', 'youtube.com/watch?v=curto', 'texto'])(
    'should refuse %s',
    (input) => {
      expect(normalizeYoutubeUrl(input)).toBeNull();
    },
  );
});
