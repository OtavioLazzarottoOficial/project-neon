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

describe('Tasks (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /tasks should create a task and [GET] /tasks should list the day in order', async () => {
    const token = await createLoggedUser();
    const create = (body: object) => request(app).post('/tasks').set('Authorization', token).send(body);

    const created = await create({ title: 'Ler', date: '2026-12-29', time: '21:00', notes: '  ' });
    await create({ title: 'Academia', date: '2026-12-28', time: '07:00', weekdays: [4, 1, 2, 2] }); // seg, ter, qui
    await create({ title: 'Remédio', date: '2026-12-29', important: true });
    await create({ title: 'Outro dia', date: '2026-12-30' });

    expect(created.status).toBe(201);
    expect(created.body.task).toMatchObject({ title: 'Ler', notes: null, time: '21:00', repeats: false, done: false });

    const response = await request(app).get('/tasks').query({ date: '2026-12-29' }).set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.date).toBe('2026-12-29');
    expect(response.body.tasks.map((task: { title: string }) => task.title)).toEqual(['Remédio', 'Academia', 'Ler']);
    expect(response.body.tasks[1]).toMatchObject({ weekdays: [1, 2, 4], repeats: true, date: '2026-12-28' });
  });

  it('[PATCH] /tasks/:id/done should mark a repeating task only on that day', async () => {
    const token = await createLoggedUser();
    const { body } = await request(app)
      .post('/tasks')
      .set('Authorization', token)
      .send({ title: 'Beber água', date: '2026-12-01', weekdays: [0, 1, 2, 3, 4, 5, 6] });
    const id = body.task.id;

    const withoutDate = await request(app).patch(`/tasks/${id}/done`).set('Authorization', token).send({ done: true });
    const beforeStart = await request(app)
      .patch(`/tasks/${id}/done`)
      .set('Authorization', token)
      .send({ done: true, date: '2026-11-30' });
    const done = await request(app)
      .patch(`/tasks/${id}/done`)
      .set('Authorization', token)
      .send({ done: true, date: '2026-12-29' });
    // Marcar de novo não duplica
    await request(app).patch(`/tasks/${id}/done`).set('Authorization', token).send({ done: true, date: '2026-12-29' });

    expect(withoutDate.status).toBe(400);
    expect(withoutDate.body.errors).toHaveProperty('date');
    expect(beforeStart.status).toBe(400);
    expect(done.status).toBe(200);
    expect(done.body.task.done).toBe(true);
    expect(await prisma.taskCompletion.count({ where: { taskId: id } })).toBe(1);

    const day = (date: string) => request(app).get('/tasks').query({ date }).set('Authorization', token);
    expect((await day('2026-12-29')).body.tasks[0].done).toBe(true);
    expect((await day('2026-12-30')).body.tasks[0].done).toBe(false);
  });

  it('[GET] /tasks should bring overdue one-off tasks until they are done', async () => {
    const token = await createLoggedUser();
    const { body } = await request(app).post('/tasks').set('Authorization', token).send({ title: 'Ligar no banco', date: '2026-12-20' });

    const before = await request(app).get('/tasks').query({ date: '2026-12-29' }).set('Authorization', token);
    await request(app).patch(`/tasks/${body.task.id}/done`).set('Authorization', token).send({ done: true });
    const after = await request(app).get('/tasks').query({ date: '2026-12-29' }).set('Authorization', token);

    expect(before.body.overdue).toEqual([expect.objectContaining({ title: 'Ligar no banco', date: '2026-12-20', done: false })]);
    expect(after.body.overdue).toEqual([]);
  });

  it('[PUT] and [DELETE] /tasks/:id should change only own tasks', async () => {
    const token = await createLoggedUser();
    const other = await createLoggedUser();
    const { body } = await request(app).post('/tasks').set('Authorization', token).send({ title: 'Mercado', date: '2026-12-29' });
    const id = body.task.id;
    const edit = { title: 'Mercado do mês', date: '2026-12-30', time: '10:00', important: true, notes: 'Arroz, feijão' };

    const foreignEdit = await request(app).put(`/tasks/${id}`).set('Authorization', other).send(edit);
    const foreignDelete = await request(app).delete(`/tasks/${id}`).set('Authorization', other);
    const edited = await request(app).put(`/tasks/${id}`).set('Authorization', token).send(edit);
    const invalid = await request(app).put(`/tasks/${id}`).set('Authorization', token).send({ ...edit, time: '25:00', weekdays: [7] });
    const deleted = await request(app).delete(`/tasks/${id}`).set('Authorization', token);

    expect(foreignEdit.status).toBe(404);
    expect(foreignDelete.status).toBe(404);
    expect(edited.status).toBe(200);
    expect(edited.body.task).toMatchObject({ title: 'Mercado do mês', date: '2026-12-30', important: true, notes: 'Arroz, feijão' });
    expect(invalid.status).toBe(400);
    expect(Object.keys(invalid.body.errors)).toEqual(expect.arrayContaining(['time', 'weekdays']));
    expect(deleted.status).toBe(204);
    expect(await prisma.task.count({ where: { id } })).toBe(0);
  });

  it('should require authentication', async () => {
    expect((await request(app).get('/tasks')).status).toBe(401);
  });
});
