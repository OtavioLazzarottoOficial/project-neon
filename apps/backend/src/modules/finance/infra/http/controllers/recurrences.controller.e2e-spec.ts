import request from 'supertest';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeAccount } from '@test/finance/factories/make-account';
import { makeCategory } from '@test/finance/factories/make-category';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { addMonths, monthOf, today } from '@/modules/finance/domain/application/utils/calendar';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { PrismaAccountMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-account-mapper';
import { PrismaCategoryMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-category-mapper';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

async function createUserWithCategories() {
  const user = makeUser();
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  const expense = makeCategory({ userId: user.id, name: 'Moradia' });
  const income = makeCategory({ userId: user.id, name: 'Salário', type: TransactionType.INCOME });
  await prisma.category.createMany({ data: [expense, income].map(PrismaCategoryMapper.toPrisma) });
  const account = makeAccount({ userId: user.id, name: 'Banco' });
  await prisma.account.create({ data: PrismaAccountMapper.toPrisma(account) });
  return {
    token: `Bearer ${await makeAccessToken(user)}`,
    expenseId: expense.id.toString(),
    incomeId: income.id.toString(),
    accountId: account.id.toString(),
  };
}

describe('Recurrences (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /recurrences should create the recurrence and the months until today', async () => {
    const { token, incomeId, accountId } = await createUserWithCategories();
    const start = addMonths(today(), -2);

    const response = await request(app).post('/recurrences').set('Authorization', token).send({
      type: 'INCOME',
      categoryId: incomeId,
      accountId,
      description: 'Salário',
      amount: 650000,
      startDate: isoDay(start),
    });

    expect(response.status).toBe(201);
    expect(response.body.recurrence).toMatchObject({ type: 'INCOME', amount: 650000, day: start.getUTCDate() });
    expect(response.body.transactions).toHaveLength(3);
    expect(response.body.transactions[0]).toMatchObject({
      date: isoDay(start),
      recurrenceId: response.body.recurrence.id,
    });

    const list = await request(app).get('/recurrences').set('Authorization', token);
    const month = await request(app).get(`/transactions?month=${monthOf(today())}`).set('Authorization', token);

    expect(list.body.recurrences).toHaveLength(1);
    expect(month.body.transactions).toHaveLength(1);
  });

  it('[POST] /recurrences should validate the body, the category and how far back it starts', async () => {
    const { token, incomeId, accountId } = await createUserWithCategories();
    const base = { type: 'EXPENSE', categoryId: incomeId, accountId, description: 'X', amount: 100, startDate: isoDay(today()) };

    const wrongCategory = await request(app).post('/recurrences').set('Authorization', token).send(base);
    const tooOld = await request(app)
      .post('/recurrences')
      .set('Authorization', token)
      .send({ ...base, type: 'INCOME', startDate: isoDay(addMonths(today(), -13)) });
    const invalid = await request(app).post('/recurrences').set('Authorization', token).send({ amount: -1 });

    expect(wrongCategory.status).toBe(400);
    expect(wrongCategory.body.errors).toHaveProperty('categoryId');
    expect(tooOld.status).toBe(400);
    expect(tooOld.body.errors).toHaveProperty('startDate');
    expect(invalid.status).toBe(400);
  });

  it('[GET] /transactions should generate due months once, even with simultaneous requests', async () => {
    const { token, expenseId, accountId } = await createUserWithCategories();
    const created = await request(app).post('/recurrences').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: expenseId,
      accountId,
      description: 'Aluguel',
      amount: 180000,
      startDate: isoDay(addMonths(today(), 1)),
    });
    expect(created.body.transactions).toHaveLength(0);

    // Simula a chegada do dia: a próxima data passa a ser dois meses atrás
    await prisma.recurrence.update({
      where: { id: created.body.recurrence.id },
      data: { nextDate: addMonths(today(), -2) },
    });

    const months = [-2, -1, 0].map((delta) => monthOf(addMonths(today(), delta)));
    await Promise.all(
      Array.from({ length: 4 }, () => request(app).get(`/transactions?month=${months[2]}`).set('Authorization', token)),
    );

    const count = await prisma.transaction.count({ where: { recurrenceId: created.body.recurrence.id } });
    const dashboard = await request(app).get(`/dashboard?month=${months[2]}`).set('Authorization', token);

    expect(count).toBe(3);
    expect(dashboard.body.summary.expense).toBe(180000);
  });

  it('[PUT] /recurrences/:id should edit own recurrences only', async () => {
    const { token, expenseId, accountId } = await createUserWithCategories();
    const other = await createUserWithCategories();
    const body = { type: 'EXPENSE', categoryId: expenseId, accountId, description: 'Academia', amount: 9000, startDate: isoDay(addMonths(today(), 1)) };
    const { body: created } = await request(app).post('/recurrences').set('Authorization', token).send(body);
    const id = created.recurrence.id;

    const edited = await request(app)
      .put(`/recurrences/${id}`)
      .set('Authorization', token)
      .send({ categoryId: expenseId, accountId, description: 'Academia nova', amount: 12000, day: 5 });
    const notMine = await request(app)
      .put(`/recurrences/${id}`)
      .set('Authorization', other.token)
      .send({ categoryId: other.expenseId, accountId: other.accountId, description: 'X', amount: 1, day: 1 });
    // Próxima data no passado: ao listar, o que chegou é lançado e a data avança para depois de hoje
    await request(app)
      .put(`/recurrences/${id}`)
      .set('Authorization', token)
      .send({ categoryId: expenseId, accountId, description: 'Academia nova', amount: 12000, day: 5 });
    await prisma.recurrence.update({ where: { id }, data: { nextDate: addMonths(today(), -1) } });
    const listed = await request(app).get('/recurrences').set('Authorization', token);
    const invalidDay = await request(app)
      .put(`/recurrences/${id}`)
      .set('Authorization', token)
      .send({ categoryId: expenseId, accountId, description: 'X', amount: 1, day: 32 });

    expect(edited.status).toBe(200);
    expect(edited.body.recurrence).toMatchObject({ description: 'Academia nova', amount: 12000, day: 5 });
    expect(edited.body.recurrence.nextDate.slice(8)).toBe('05');
    expect(notMine.status).toBe(404);
    expect(invalidDay.status).toBe(400);
    expect(new Date(listed.body.recurrences[0].nextDate).getTime()).toBeGreaterThan(today().getTime());
  });

  it('[DELETE] /recurrences/:id should stop it, keep the transactions and free the category only after them', async () => {
    const { token, expenseId, accountId } = await createUserWithCategories();
    const { body: created } = await request(app).post('/recurrences').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: expenseId,
      accountId,
      description: 'Internet',
      amount: 12000,
      startDate: isoDay(today()),
    });

    const inUse = await request(app).delete(`/categories/${expenseId}`).set('Authorization', token);
    const stopped = await request(app).delete(`/recurrences/${created.recurrence.id}`).set('Authorization', token);
    const again = await request(app).delete(`/recurrences/${created.recurrence.id}`).set('Authorization', token);
    const kept = await prisma.transaction.findMany({ where: { id: created.transactions[0].id } });

    expect(inUse.status).toBe(409);
    expect(stopped.status).toBe(204);
    expect(again.status).toBe(404);
    expect(kept).toHaveLength(1);
    expect(kept[0].recurrenceId).toBeNull();
  });
});
