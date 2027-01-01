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

const foodBody = {
  name: 'Whey protein',
  group: 'PROTEIN',
  calories: 400,
  protein: 80.04,
  carbs: 8,
  fat: 6,
  serving: { name: 'scoop', grams: 30 },
};

describe('Nutrition (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('should list the default foods and manage own foods', async () => {
    const token = await createLoggedUser();

    const list = await request(app).get('/foods').set('Authorization', token);
    expect(list.status).toBe(200);
    expect(list.body.foods.find((food: { name: string }) => food.name === 'Arroz branco cozido')).toMatchObject({
      group: 'CARBS',
      calories: 128.3,
      serving: null,
    });

    const created = await request(app).post('/foods').set('Authorization', token).send(foodBody);
    expect(created.status).toBe(201);
    expect(created.body.food).toMatchObject({ protein: 80, serving: { name: 'scoop', grams: 30 } });

    const duplicated = await request(app).post('/foods').set('Authorization', token).send({ ...foodBody, name: 'WHEY PROTEIN' });
    expect(duplicated.status).toBe(409);

    const tooMuch = await request(app).post('/foods').set('Authorization', token).send({ ...foodBody, name: 'X', carbs: 50 });
    expect(tooMuch.status).toBe(400);
    expect(tooMuch.body.errors.fat).toBeDefined();

    const edited = await request(app)
      .put(`/foods/${created.body.food.id}`)
      .set('Authorization', token)
      .send({ ...foodBody, serving: null });
    expect(edited.body.food.serving).toBeNull();

    const other = await createLoggedUser();
    const notMine = await request(app).delete(`/foods/${created.body.food.id}`).set('Authorization', other);
    expect(notMine.status).toBe(404);
  });

  it('should log meals, water and goals and sum the day', async () => {
    const token = await createLoggedUser();
    const { body } = await request(app).post('/foods').set('Authorization', token).send(foodBody);
    const foodId = body.food.id;

    const entry = await request(app)
      .post('/meal-entries')
      .set('Authorization', token)
      .send({ date: '2026-12-29', meal: 'BREAKFAST', foodId, grams: 30 });
    expect(entry.status).toBe(201);
    expect(entry.body.entry).toMatchObject({ name: 'Whey protein', grams: 30, calories: 120, protein: 24 });

    const patched = await request(app)
      .patch(`/meal-entries/${entry.body.entry.id}`)
      .set('Authorization', token)
      .send({ grams: 45 });
    expect(patched.body.entry).toMatchObject({ meal: 'BREAKFAST', grams: 45, calories: 180 });

    await request(app).post('/meal-entries').set('Authorization', token).send({ date: '2026-12-29', meal: 'SNACK', foodId, grams: 15 });
    await request(app).post('/meal-entries').set('Authorization', token).send({ date: '2026-12-28', meal: 'SNACK', foodId, grams: 100 });

    const glass = await request(app).post('/water-intakes').set('Authorization', token).send({ date: '2026-12-29', ml: 250 });
    await request(app).post('/water-intakes').set('Authorization', token).send({ date: '2026-12-29', ml: 500 });
    await request(app).delete(`/water-intakes/${glass.body.intake.id}`).set('Authorization', token);

    const goals = await request(app)
      .put('/nutrition-goals')
      .set('Authorization', token)
      .send({ calories: 2200, protein: 150, waterMl: 2500 });
    expect(goals.body.goals).toEqual({ calories: 2200, protein: 150, carbs: null, fat: null, waterMl: 2500 });

    // Apagar o alimento não muda o dia
    await request(app).delete(`/foods/${foodId}`).set('Authorization', token);

    const day = await request(app).get('/nutrition').query({ date: '2026-12-29' }).set('Authorization', token);
    expect(day.status).toBe(200);
    expect(day.body.entries).toHaveLength(2);
    expect(day.body.entries[0]).toMatchObject({ foodId: null, name: 'Whey protein' });
    expect(day.body.totals).toEqual({ calories: 240, protein: 48, carbs: 4.8, fat: 3.6 });
    expect(day.body.water).toMatchObject({ totalMl: 500 });
    expect(day.body.goals.calories).toBe(2200);
  });

  it("should not log another user's food nor touch another user's entries", async () => {
    const owner = await createLoggedUser();
    const other = await createLoggedUser();
    const { body } = await request(app).post('/foods').set('Authorization', owner).send(foodBody);

    const foreign = await request(app)
      .post('/meal-entries')
      .set('Authorization', other)
      .send({ date: '2026-12-29', meal: 'LUNCH', foodId: body.food.id, grams: 30 });
    expect(foreign.status).toBe(400);
    expect(foreign.body.errors.foodId).toBeDefined();

    const entry = await request(app)
      .post('/meal-entries')
      .set('Authorization', owner)
      .send({ date: '2026-12-29', meal: 'LUNCH', foodId: body.food.id, grams: 30 });
    const patch = await request(app).patch(`/meal-entries/${entry.body.entry.id}`).set('Authorization', other).send({ grams: 1 });
    const remove = await request(app).delete(`/meal-entries/${entry.body.entry.id}`).set('Authorization', other);
    const empty = await request(app).patch(`/meal-entries/${entry.body.entry.id}`).set('Authorization', owner).send({});

    expect(patch.status).toBe(404);
    expect(remove.status).toBe(404);
    expect(empty.status).toBe(400);
  });

  it('should sum each day of the week for the history', async () => {
    const token = await createLoggedUser();
    const { body } = await request(app).post('/foods').set('Authorization', token).send(foodBody);
    const foodId = body.food.id;
    await request(app).post('/meal-entries').set('Authorization', token).send({ date: '2026-12-28', meal: 'LUNCH', foodId, grams: 30 });
    await request(app).post('/meal-entries').set('Authorization', token).send({ date: '2026-12-28', meal: 'SNACK', foodId, grams: 15 });
    await request(app).post('/water-intakes').set('Authorization', token).send({ date: '2026-12-29', ml: 500 });
    await request(app).put('/nutrition-goals').set('Authorization', token).send({ calories: 2000 });

    const history = await request(app)
      .get('/nutrition/history')
      .query({ from: '2026-12-28', to: '2027-01-03' })
      .set('Authorization', token);

    expect(history.status).toBe(200);
    expect(history.body.days).toHaveLength(7);
    expect(history.body.days[0]).toEqual({ date: '2026-12-28', calories: 180, protein: 36, carbs: 3.6, fat: 2.7, entries: 2, waterMl: 0 });
    expect(history.body.days[1]).toMatchObject({ date: '2026-12-29', calories: 0, entries: 0, waterMl: 500 });
    expect(history.body.goals.calories).toBe(2000);

    const tooLong = await request(app).get('/nutrition/history').query({ from: '2026-12-01', to: '2027-01-15' }).set('Authorization', token);
    const reversed = await request(app).get('/nutrition/history').query({ from: '2027-01-03', to: '2026-12-28' }).set('Authorization', token);
    expect(tooLong.status).toBe(400);
    expect(reversed.status).toBe(400);
  });
});
