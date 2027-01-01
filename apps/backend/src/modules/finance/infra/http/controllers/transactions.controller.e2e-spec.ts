import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeAccount } from '@test/finance/factories/make-account';
import { makeCategory } from '@test/finance/factories/make-category';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { PrismaAccountMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-account-mapper';
import { PrismaCategoryMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-category-mapper';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

/** Usuário com uma categoria de despesa e uma de receita. */
async function createUserWithCategories() {
  const user = makeUser();
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  const expense = makeCategory({ userId: user.id, name: 'Mercado' });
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

describe('Transactions (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[POST] /transactions should create a transaction and list it with the month totals', async () => {
    const { token, expenseId, incomeId, accountId } = await createUserWithCategories();

    const created = await request(app).post('/transactions').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: expenseId,
      accountId,
      description: 'Mercado do mês',
      amount: 45090,
      date: '2026-12-29',
    });
    await request(app).post('/transactions').set('Authorization', token).send({
      type: 'INCOME',
      categoryId: incomeId,
      accountId,
      description: 'Salário',
      amount: 700000,
      date: '2026-12-05',
    });

    expect(created.status).toBe(201);
    expect(created.body.transactions).toEqual([
      {
        id: expect.any(String),
        categoryId: expenseId,
        accountId,
        type: 'EXPENSE',
        description: 'Mercado do mês',
        amount: 45090,
        date: '2026-12-29',
        installment: null,
        recurrenceId: null,
        createdAt: expect.any(String),
      },
    ]);

    const list = await request(app).get('/transactions?month=2026-12').set('Authorization', token);
    const expenses = await request(app).get('/transactions?month=2026-12&type=EXPENSE').set('Authorization', token);
    const january = await request(app).get('/transactions?month=2027-01').set('Authorization', token);

    expect(list.status).toBe(200);
    expect(list.body.transactions.map((item: { date: string }) => item.date)).toEqual(['2026-12-29', '2026-12-05']);
    expect(list.body.summary).toEqual({ income: 700000, expense: 45090, balance: 654910 });
    expect(expenses.body.transactions).toHaveLength(1);
    expect(january.body.transactions).toHaveLength(0);
  });

  it('[POST] /transactions should create one installment per month', async () => {
    const { token, expenseId, accountId } = await createUserWithCategories();

    const response = await request(app).post('/transactions').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: expenseId,
      accountId,
      description: 'Notebook',
      amount: 10000,
      date: '2026-12-31',
      installments: 3,
    });

    expect(response.status).toBe(201);
    expect(response.body.transactions.map((item: { amount: number; date: string }) => [item.amount, item.date])).toEqual([
      [3334, '2026-12-31'],
      [3333, '2027-01-31'],
      [3333, '2027-02-28'],
    ]);
    expect(response.body.transactions[1].installment).toMatchObject({ number: 2, total: 3 });
  });

  it('[POST] /transactions should validate the body and the category', async () => {
    const { token, incomeId, accountId } = await createUserWithCategories();
    const other = await createUserWithCategories();

    const invalid = await request(app).post('/transactions').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: 'x',
      description: '',
      amount: 10.5,
      date: '2026-13-01',
    });
    const wrongType = await request(app).post('/transactions').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: incomeId,
      accountId,
      description: 'X',
      amount: 100,
      date: '2026-12-01',
    });
    const foreign = await request(app).post('/transactions').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: other.expenseId,
      accountId: other.accountId,
      description: 'X',
      amount: 100,
      date: '2026-12-01',
    });

    expect(invalid.status).toBe(400);
    expect(Object.keys(invalid.body.errors)).toEqual(
      expect.arrayContaining(['categoryId', 'accountId', 'description', 'amount', 'date']),
    );
    expect(wrongType.status).toBe(400);
    expect(wrongType.body.errors).toHaveProperty('categoryId');
    expect(foreign.status).toBe(400);

    const foreignAccount = await request(app).post('/transactions').set('Authorization', token).send({
      type: 'INCOME',
      categoryId: incomeId,
      accountId: other.accountId,
      description: 'X',
      amount: 100,
      date: '2026-12-01',
    });
    expect(foreignAccount.status).toBe(400);
    expect(foreignAccount.body.errors).toHaveProperty('accountId');
  });

  it('[GET] /transactions should require a valid month and show only own transactions', async () => {
    const mine = await createUserWithCategories();
    const other = await createUserWithCategories();
    await request(app).post('/transactions').set('Authorization', other.token).send({
      type: 'EXPENSE',
      categoryId: other.expenseId,
      accountId: other.accountId,
      description: 'Do outro',
      amount: 100,
      date: '2026-12-10',
    });

    const missingMonth = await request(app).get('/transactions').set('Authorization', mine.token);
    const list = await request(app).get('/transactions?month=2026-12').set('Authorization', mine.token);

    expect(missingMonth.status).toBe(400);
    expect(list.body.transactions).toHaveLength(0);
    expect(list.body.summary).toEqual({ income: 0, expense: 0, balance: 0 });
  });

  it('[PUT] /transactions/:id should edit own transactions only', async () => {
    const { token, expenseId, incomeId, accountId } = await createUserWithCategories();
    const other = await createUserWithCategories();
    const created = await request(app).post('/transactions').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: expenseId,
      accountId,
      description: 'Errado',
      amount: 100,
      date: '2026-12-10',
    });
    const id = created.body.transactions[0].id;
    const body = { type: 'INCOME', categoryId: incomeId, accountId, description: 'Reembolso', amount: 2500, date: '2026-12-11' };

    const edited = await request(app).put(`/transactions/${id}`).set('Authorization', token).send(body);
    const notMine = await request(app).put(`/transactions/${id}`).set('Authorization', other.token).send(body);

    expect(edited.status).toBe(200);
    expect(edited.body.transaction).toMatchObject(body);
    expect(notMine.status).toBe(404);
  });

  it('[DELETE] /transactions/:id should delete one installment or all of them', async () => {
    const { token, expenseId, accountId } = await createUserWithCategories();
    const create = () =>
      request(app).post('/transactions').set('Authorization', token).send({
        type: 'EXPENSE',
        categoryId: expenseId,
        accountId,
        description: 'Parcelado',
        amount: 300,
        date: '2026-12-01',
        installments: 3,
      });
    const first = (await create()).body.transactions;
    const second = (await create()).body.transactions;

    const single = await request(app).delete(`/transactions/${first[0].id}`).set('Authorization', token);
    const all = await request(app).delete(`/transactions/${second[1].id}?scope=all`).set('Authorization', token);
    const missing = await request(app).delete(`/transactions/${randomUUID()}`).set('Authorization', token);

    expect(single.status).toBe(204);
    expect(all.status).toBe(204);
    expect(missing.status).toBe(404);
    expect(await prisma.transaction.count({ where: { description: 'Parcelado' } })).toBe(2);
  });
});
