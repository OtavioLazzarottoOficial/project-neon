import request from 'supertest';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

async function createLoggedUser() {
  const user = makeUser();
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return `Bearer ${await makeAccessToken(user)}`;
}

const planBody = {
  name: 'Treino A',
  weekdays: [4, 1, 1],
  exercises: [
    { name: 'Supino reto', kind: 'STRENGTH', sets: [{ reps: 10, weight: 40000 }, { reps: 10, weight: 40000 }, { reps: 10, weight: 40000 }], restSeconds: 60 },
    { name: 'Esteira', kind: 'CARDIO', durationSeconds: 1200, distanceMeters: 3000 },
  ],
};

describe('Fitness (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('should list the default catalog and manage own exercises with a YouTube video', async () => {
    const token = await createLoggedUser();

    const list = await request(app).get('/exercises').set('Authorization', token);
    expect(list.status).toBe(200);
    expect(list.body.exercises.length).toBeGreaterThan(50);
    expect(list.body.exercises).toContainEqual(
      expect.objectContaining({ name: 'Esteira', muscleGroup: 'CARDIO', kind: 'CARDIO', videoUrl: null }),
    );

    const created = await request(app)
      .post('/exercises')
      .set('Authorization', token)
      .send({ name: 'Supino com pausa', muscleGroup: 'CHEST', videoUrl: 'https://youtu.be/dQw4w9WgXcQ?si=x' });
    expect(created.status).toBe(201);
    expect(created.body.exercise).toMatchObject({ kind: 'STRENGTH', videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });

    const notYoutube = await request(app)
      .post('/exercises')
      .set('Authorization', token)
      .send({ name: 'Outro', muscleGroup: 'CHEST', videoUrl: 'https://vimeo.com/1' });
    expect(notYoutube.status).toBe(400);
    expect(notYoutube.body.errors.videoUrl).toBeDefined();

    const duplicate = await request(app).post('/exercises').set('Authorization', token).send({ name: 'esteira', muscleGroup: 'CARDIO' });
    expect(duplicate.status).toBe(409);

    const id = created.body.exercise.id;
    const toCardio = await request(app).put(`/exercises/${id}`).set('Authorization', token).send({ name: 'X', muscleGroup: 'CARDIO' });
    expect(toCardio.status).toBe(400);

    const other = await createLoggedUser();
    expect((await request(app).put(`/exercises/${id}`).set('Authorization', other).send({ name: 'X', muscleGroup: 'CHEST' })).status).toBe(
      404,
    );
  });

  it('should use list exercises in plans: refuse foreign ones, follow renames and keep the name after delete', async () => {
    const token = await createLoggedUser();
    const other = await createLoggedUser();
    const { body: mine } = await request(app)
      .post('/exercises')
      .set('Authorization', token)
      .send({ name: 'Supino com pausa', muscleGroup: 'CHEST' });
    const { body: theirs } = await request(app).post('/exercises').set('Authorization', other).send({ name: 'Remada', muscleGroup: 'BACK' });
    const plan = (exerciseId: string) => ({
      name: `Ficha ${exerciseId.slice(0, 6)}`,
      exercises: [{ exerciseId, name: 'qualquer', kind: 'STRENGTH', sets: [{ reps: 10 }] }],
    });

    const foreign = await request(app).post('/workout-plans').set('Authorization', token).send(plan(theirs.exercise.id));
    expect(foreign.status).toBe(400);
    expect(foreign.body.errors.exercises).toBeDefined();

    const created = await request(app).post('/workout-plans').set('Authorization', token).send(plan(mine.exercise.id));
    expect(created.status).toBe(201);
    expect(created.body.plan.exercises[0]).toMatchObject({ exerciseId: mine.exercise.id, name: 'Supino com pausa' });

    await request(app).put(`/exercises/${mine.exercise.id}`).set('Authorization', token).send({ name: 'Supino pausado', muscleGroup: 'CHEST' });
    const renamed = await request(app).get('/workout-plans').set('Authorization', token);
    expect(renamed.body.plans[0].exercises[0].name).toBe('Supino pausado');

    const started = await request(app).post('/workouts').set('Authorization', token).send({ planId: created.body.plan.id });
    expect(started.body.workout.exercises[0]).toMatchObject({ exerciseId: mine.exercise.id, name: 'Supino pausado' });

    expect((await request(app).delete(`/exercises/${mine.exercise.id}`).set('Authorization', token)).status).toBe(204);
    const afterDelete = await request(app).get('/workout-plans').set('Authorization', token);
    expect(afterDelete.body.plans[0].exercises[0]).toMatchObject({ exerciseId: null, name: 'Supino pausado' });
  });

  it('should create, list, edit and delete workout plans', async () => {
    const token = await createLoggedUser();
    const pyramid = [{ reps: 12, weight: 40000 }, { reps: 10, weight: 50000 }, { reps: 8, weight: 60000 }, { reps: 8 }];

    const created = await request(app).post('/workout-plans').set('Authorization', token).send(planBody);
    expect(created.status).toBe(201);
    expect(created.body.plan).toMatchObject({ name: 'Treino A', weekdays: [1, 4] });
    expect(created.body.plan.exercises[1]).toMatchObject({ kind: 'CARDIO', sets: [], durationSeconds: 1200 });

    const duplicate = await request(app).post('/workout-plans').set('Authorization', token).send({ ...planBody, name: 'treino a' });
    expect(duplicate.status).toBe(409);

    for (const sets of [[], [{ reps: 0 }], 3]) {
      const invalid = await request(app)
        .post('/workout-plans')
        .set('Authorization', token)
        .send({ name: 'B', exercises: [{ name: 'Rosca', kind: 'STRENGTH', sets }] });
      expect(invalid.status).toBe(400);
    }

    const id = created.body.plan.id;
    const [supino] = created.body.plan.exercises;
    const edited = await request(app)
      .put(`/workout-plans/${id}`)
      .set('Authorization', token)
      .send({ name: 'Treino A - Peito', weekdays: [], exercises: [{ ...supino, sets: pyramid }] });
    expect(edited.status).toBe(200);
    // Sem carga na série: fica null
    expect(edited.body.plan.exercises).toEqual([
      expect.objectContaining({ id: supino.id, sets: pyramid.map((set) => ({ weight: null, ...set })) }),
    ]);
    expect((await request(app).get('/workout-plans').set('Authorization', token)).body.plans[0].exercises[0].sets).toEqual(
      pyramid.map((set) => ({ weight: null, ...set })),
    );

    const other = await createLoggedUser();
    expect((await request(app).get('/workout-plans').set('Authorization', other)).body.plans).toEqual([]);
    expect((await request(app).delete(`/workout-plans/${id}`).set('Authorization', other)).status).toBe(404);

    expect((await request(app).delete(`/workout-plans/${id}`).set('Authorization', token)).status).toBe(204);
    expect((await request(app).get('/workout-plans').set('Authorization', token)).body.plans).toEqual([]);
  });

  it('should run a workout: start, mark sets, add a set, finish and keep it after deleting the plan', async () => {
    const token = await createLoggedUser();
    const { body } = await request(app).post('/workout-plans').set('Authorization', token).send(planBody);
    const planId = body.plan.id;

    const started = await request(app).post('/workouts').set('Authorization', token).send({ planId, date: '2026-12-28' });
    expect(started.status).toBe(201);
    const workout = started.body.workout;
    expect(workout).toMatchObject({ name: 'Treino A', date: '2026-12-28', inProgress: true, summary: { setsDone: 0, setsTotal: 4 } });

    const again = await request(app).post('/workouts').set('Authorization', token).send({ planId });
    expect(again.status).toBe(409);
    expect(again.body.workoutId).toBe(workout.id);

    const current = await request(app).get('/workouts/current').set('Authorization', token);
    expect(current.body.workout.id).toBe(workout.id);

    const [supino] = workout.exercises;
    // Ao mesmo tempo: uma série não pode desfazer a outra
    await Promise.all(
      supino.sets.map((set: { id: string }, index: number) =>
        request(app)
          .patch(`/workouts/${workout.id}/sets/${set.id}`)
          .set('Authorization', token)
          .send({ done: true, weight: 40000 + index * 2500 }),
      ),
    );
    const marked = await request(app).get(`/workouts/${workout.id}`).set('Authorization', token);
    expect(marked.body.workout.summary.setsDone).toBe(3);

    const added = await request(app).post(`/workouts/${workout.id}/exercises/${supino.id}/sets`).set('Authorization', token);
    expect(added.status).toBe(201);
    const extra = added.body.workout.exercises[0].sets[3];
    expect(extra).toMatchObject({ reps: 10, weight: 45000, done: false });

    const removed = await request(app).delete(`/workouts/${workout.id}/sets/${extra.id}`).set('Authorization', token);
    expect(removed.body.workout.exercises[0].sets).toHaveLength(3);

    const finished = await request(app)
      .patch(`/workouts/${workout.id}/finish`)
      .set('Authorization', token)
      .send({ notes: 'Bom treino' });
    expect(finished.status).toBe(200);
    // 10 × 40 kg + 10 × 42,5 kg + 10 × 45 kg = 1.275 kg
    expect(finished.body.workout).toMatchObject({ inProgress: false, notes: 'Bom treino', summary: { setsDone: 3, volume: 1_275_000 } });
    expect((await request(app).get('/workouts/current').set('Authorization', token)).body.workout).toBeNull();

    // Apagar a ficha mantém o treino no histórico e na evolução
    await request(app).delete(`/workout-plans/${planId}`).set('Authorization', token);
    const history = await request(app).get('/workouts').query({ month: '2026-12' }).set('Authorization', token);
    expect(history.body.workouts).toEqual([expect.objectContaining({ id: workout.id, planId: null })]);

    const progress = await request(app).get('/workout-progress').set('Authorization', token);
    expect(progress.body.exercises).toEqual([{ exerciseId: null, name: 'Supino reto', points: [{ date: '2026-12-28', weight: 45000, reps: 10 }] }]);
  });

  it("should not let a user see or change another user's workout", async () => {
    const token = await createLoggedUser();
    const other = await createLoggedUser();
    const { body } = await request(app).post('/workout-plans').set('Authorization', token).send(planBody);
    const { body: started } = await request(app).post('/workouts').set('Authorization', token).send({ planId: body.plan.id });
    const { id, exercises } = started.workout;

    expect((await request(app).post('/workouts').set('Authorization', other).send({ planId: body.plan.id })).status).toBe(400);
    expect((await request(app).get(`/workouts/${id}`).set('Authorization', other)).status).toBe(404);
    expect(
      (await request(app).patch(`/workouts/${id}/sets/${exercises[0].sets[0].id}`).set('Authorization', other).send({ done: true })).status,
    ).toBe(404);
    expect((await request(app).delete(`/workouts/${id}`).set('Authorization', other)).status).toBe(404);
    expect((await request(app).delete(`/workouts/${id}`).set('Authorization', token)).status).toBe(204);
  });
});
