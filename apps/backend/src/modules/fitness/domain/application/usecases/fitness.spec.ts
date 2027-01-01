import { makePlanExercise, makePlanSets, makeWorkoutPlan } from '@test/fitness/factories/make-workout-plan';
import { InMemoryExercisesRepository } from '@test/fitness/inMemory/repositories/in-memory-exercises-repository';
import { InMemoryWorkoutPlansRepository } from '@test/fitness/inMemory/repositories/in-memory-workout-plans-repository';
import { InMemoryWorkoutsRepository } from '@test/fitness/inMemory/repositories/in-memory-workouts-repository';
import { parseDay } from '@/core/date/day';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { WorkoutInProgressError } from '@/modules/fitness/domain/application/usecases/errors/workout-in-progress-error';
import { WorkoutPlanAlreadyExistsError } from '@/modules/fitness/domain/application/usecases/errors/workout-plan-already-exists-error';
import { CreateWorkoutPlanUseCase, EditWorkoutPlanUseCase } from '@/modules/fitness/domain/application/usecases/workout-plans';
import {
  AddWorkoutSetUseCase,
  FinishWorkoutUseCase,
  GetWorkoutProgressUseCase,
  StartWorkoutUseCase,
  UpdateWorkoutSetUseCase,
} from '@/modules/fitness/domain/application/usecases/workouts';

let exercisesRepository: InMemoryExercisesRepository;
let plans: InMemoryWorkoutPlansRepository;
let workouts: InMemoryWorkoutsRepository;
let start: StartWorkoutUseCase;
let updateSet: UpdateWorkoutSetUseCase;
let finish: FinishWorkoutUseCase;

const cardio = makePlanExercise({
  name: 'Esteira',
  kind: 'CARDIO',
  sets: [],
  restSeconds: null,
  durationSeconds: 1200,
  distanceMeters: 3000,
});

/** Começa o treino da ficha no dia e devolve o treino (falha o teste se não começar). */
async function startOn(userId: string, planId: string, day: string) {
  const result = await start.execute({ userId, planId, date: parseDay(day) });
  if (result.isLeft()) throw result.value;
  return result.value.workout;
}

/** Começa a ficha, marca todas as séries com a carga dada e termina. */
async function doWorkout(userId: string, planId: string, day: string, weight: number) {
  const workout = await startOn(userId, planId, day);
  for (const exercise of workout.exercises) {
    for (const set of exercise.sets) {
      await updateSet.execute({ userId, workoutId: workout.id.toString(), setId: set.id, values: { weight, done: true } });
    }
  }
  await finish.execute({ userId, workoutId: workout.id.toString(), notes: null });
  return workout;
}

describe('Fitness use cases', () => {
  beforeEach(() => {
    exercisesRepository = new InMemoryExercisesRepository();
    plans = new InMemoryWorkoutPlansRepository();
    workouts = new InMemoryWorkoutsRepository();
    start = new StartWorkoutUseCase(plans, workouts);
    updateSet = new UpdateWorkoutSetUseCase(workouts);
    finish = new FinishWorkoutUseCase(workouts);
  });

  it('should not create two plans with the same name (ignoring case)', async () => {
    const create = new CreateWorkoutPlanUseCase(plans, exercisesRepository);
    const data = { userId: 'user-1', weekdays: [], exercises: [makePlanExercise()] };

    expect((await create.execute({ ...data, name: 'Treino A' })).isRight()).toBe(true);
    expect((await create.execute({ ...data, name: 'treino a' })).value).toBeInstanceOf(WorkoutPlanAlreadyExistsError);
    expect((await create.execute({ ...data, userId: 'user-2', name: 'Treino A' })).isRight()).toBe(true);
  });

  it('should keep exercise ids on edit and treat foreign ids as new exercises', async () => {
    const plan = makeWorkoutPlan();
    plans.items.push(plan);
    const kept = plan.exercises[0];

    const result = await new EditWorkoutPlanUseCase(plans, exercisesRepository).execute({
      userId: plan.userId.toString(),
      planId: plan.id.toString(),
      name: 'Treino A',
      weekdays: [2],
      exercises: [{ ...kept, sets: makePlanSets(3, 12) }, makePlanExercise({ id: 'de-outra-ficha', name: 'Remada' })],
    });

    expect(result.isRight()).toBe(true);
    expect(plan.exercises[0]).toMatchObject({ id: kept.id, sets: makePlanSets(3, 12) });
    expect(plan.exercises[1].id).not.toBe('de-outra-ficha');
    expect(plan.weekdays).toEqual([2]);
  });

  it('should start a workout with one set per planned set and cardio as a single set', async () => {
    const plan = makeWorkoutPlan({ exercises: [makePlanExercise({ sets: makePlanSets(4) }), cardio] });
    plans.items.push(plan);

    const workout = await startOn(plan.userId.toString(), plan.id.toString(), '2026-12-29');

    expect(workout.name).toBe('Treino A');
    expect(workout.exercises[0].sets).toHaveLength(4);
    expect(workout.exercises[0].sets[0]).toMatchObject({ reps: 10, weight: 40_000, done: false });
    expect(workout.exercises[1].sets).toEqual([expect.objectContaining({ durationSeconds: 1200, distanceMeters: 3000 })]);
  });

  it('should suggest the last weight done for the exercise', async () => {
    const plan = makeWorkoutPlan();
    plans.items.push(plan);
    const userId = plan.userId.toString();

    await doWorkout(userId, plan.id.toString(), '2026-12-21', 45_000);
    await doWorkout(userId, plan.id.toString(), '2026-12-24', 50_000);

    const workout = await startOn(userId, plan.id.toString(), '2026-12-29');
    expect(workout.exercises[0].sets[0].weight).toBe(50_000);
  });

  it('should keep a pyramid: each set with its own reps and the load of the same set last time', async () => {
    // Agachamento: 12, 10, 8 e 8 repetições, subindo a carga a cada série
    const pyramid = [
      { reps: 12, weight: 40_000 },
      { reps: 10, weight: 50_000 },
      { reps: 8, weight: 60_000 },
      { reps: 8, weight: 70_000 },
    ];
    const plan = makeWorkoutPlan({ exercises: [makePlanExercise({ name: 'Agachamento', sets: pyramid })] });
    plans.items.push(plan);
    const userId = plan.userId.toString();

    const first = await startOn(userId, plan.id.toString(), '2026-12-21');
    expect(first.exercises[0].sets.map(({ reps, weight }) => ({ reps, weight }))).toEqual(pyramid);

    // Sobe a 1ª e a 4ª séries; a 3ª fica sem fazer
    const done = [42_500, 50_000, null, 75_000];
    for (const [index, set] of first.exercises[0].sets.entries()) {
      if (done[index] === null) continue;
      await updateSet.execute({ userId, workoutId: first.id.toString(), setId: set.id, values: { weight: done[index], done: true } });
    }
    await finish.execute({ userId, workoutId: first.id.toString(), notes: null });

    const next = await startOn(userId, plan.id.toString(), '2026-12-24');
    expect(next.exercises[0].sets.map(({ reps, weight }) => ({ reps, weight }))).toEqual([
      { reps: 12, weight: 42_500 },
      { reps: 10, weight: 50_000 },
      { reps: 8, weight: 60_000 },
      { reps: 8, weight: 75_000 },
    ]);
  });

  it('should allow only one workout in progress', async () => {
    const plan = makeWorkoutPlan();
    plans.items.push(plan);
    const input = { userId: plan.userId.toString(), planId: plan.id.toString(), date: parseDay('2026-12-29') };

    const first = await startOn(input.userId, input.planId, '2026-12-29');
    const second = await start.execute(input);

    expect(second.value).toBeInstanceOf(WorkoutInProgressError);
    expect(second.value).toMatchObject({ workoutId: first.id.toString() });
  });

  it("should not start another user's plan nor change another user's workout", async () => {
    const plan = makeWorkoutPlan();
    plans.items.push(plan);

    const started = await start.execute({ userId: 'other', planId: plan.id.toString(), date: parseDay('2026-12-29') });
    expect(started.value).toBeInstanceOf(ResourceNotFoundError);

    const workout = await startOn(plan.userId.toString(), plan.id.toString(), '2026-12-29');
    const changed = await updateSet.execute({
      userId: 'other',
      workoutId: workout.id.toString(),
      setId: workout.exercises[0].sets[0].id,
      values: { done: true },
    });
    expect(changed.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it('should add a set copying the last one', async () => {
    const plan = makeWorkoutPlan({ exercises: [makePlanExercise({ sets: makePlanSets(1, 8, 20_000) })] });
    plans.items.push(plan);
    const userId = plan.userId.toString();
    const workout = await startOn(userId, plan.id.toString(), '2026-12-29');
    const workoutId = workout.id.toString();
    await updateSet.execute({ userId, workoutId, setId: workout.exercises[0].sets[0].id, values: { done: true } });

    await new AddWorkoutSetUseCase(workouts).execute({ userId, workoutId, exerciseId: workout.exercises[0].id });

    expect(workout.exercises[0].sets).toHaveLength(2);
    expect(workout.exercises[0].sets[1]).toMatchObject({ reps: 8, weight: 20_000, done: false });
  });

  it('should build the load progress with the heaviest set of each day', async () => {
    const plan = makeWorkoutPlan({ exercises: [makePlanExercise({ sets: makePlanSets(2) }), cardio] });
    plans.items.push(plan);
    const userId = plan.userId.toString();

    await doWorkout(userId, plan.id.toString(), '2026-12-21', 40_000);
    const second = await doWorkout(userId, plan.id.toString(), '2026-12-24', 42_000);
    // Uma série mais pesada no mesmo dia vale como o ponto do dia
    await updateSet.execute({
      userId,
      workoutId: second.id.toString(),
      setId: second.exercises[0].sets[1].id,
      values: { weight: 45_000, reps: 6 },
    });

    const { exercises } = (await new GetWorkoutProgressUseCase(workouts).execute({ userId })).value;

    expect(exercises).toHaveLength(1);
    expect(exercises[0].name).toBe('Supino reto');
    expect(exercises[0].points).toEqual([
      { date: parseDay('2026-12-21'), weight: 40_000, reps: 10 },
      { date: parseDay('2026-12-24'), weight: 45_000, reps: 6 },
    ]);
  });
});
