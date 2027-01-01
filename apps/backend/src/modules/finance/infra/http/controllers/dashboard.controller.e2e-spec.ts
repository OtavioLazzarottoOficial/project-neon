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

describe('Dashboard (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[GET] /dashboard should summarize only the own transactions of the month and the history', async () => {
    const { token, expenseId, incomeId, accountId } = await createUserWithCategories();
    const other = await createUserWithCategories();

    const create = (auth: string, body: object) => request(app).post('/transactions').set('Authorization', auth).send(body);
    await create(token, { type: 'INCOME', categoryId: incomeId, accountId, description: 'Salário', amount: 700000, date: '2026-12-05' });
    await create(token, { type: 'EXPENSE', categoryId: expenseId, accountId, description: 'TV', amount: 300000, date: '2026-11-20', installments: 3 });
    await create(other.token, { type: 'EXPENSE', categoryId: other.expenseId, accountId: other.accountId, description: 'Outro', amount: 999, date: '2026-12-10' });

    const response = await request(app).get('/dashboard?month=2026-12').set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({ income: 700000, expense: 100000, balance: 600000 });
    expect(response.body.expensesByCategory).toEqual([{ categoryId: expenseId, amount: 100000 }]);
    expect(response.body.history).toHaveLength(6);
    expect(response.body.spendingLimit).toEqual({ default: null, month: null });
    expect(response.body.history.slice(-2)).toEqual([
      { month: '2026-11', income: 0, expense: 100000 },
      { month: '2026-12', income: 700000, expense: 100000 },
    ]);
  });

  it('[GET] /dashboard should require a valid month and authentication', async () => {
    const { token } = await createUserWithCategories();

    const invalid = await request(app).get('/dashboard?month=2026-13').set('Authorization', token);
    const anonymous = await request(app).get('/dashboard?month=2026-12');

    expect(invalid.status).toBe(400);
    expect(anonymous.status).toBe(401);
  });

  it('[PUT] /spending-limit should set the limit of every month and of a single month', async () => {
    const { token } = await createUserWithCategories();
    const other = await createUserWithCategories();
    const put = (body: object, auth = token) => request(app).put('/spending-limit').set('Authorization', auth).send(body);

    const everyMonth = await put({ amount: 400000 });
    const december = await put({ month: '2026-12', amount: 500000 });
    const invalid = await put({ month: '2026-13', amount: -1 });

    expect(everyMonth.status).toBe(200);
    expect(everyMonth.body.spendingLimit).toEqual({ default: 400000 });
    expect(december.body.spendingLimit).toEqual({ default: 400000, month: 500000 });
    expect(invalid.status).toBe(400);
    expect(Object.keys(invalid.body.errors)).toEqual(expect.arrayContaining(['month', 'amount']));

    const dashboard = (month: string, auth = token) =>
      request(app).get(`/dashboard?month=${month}`).set('Authorization', auth);
    expect((await dashboard('2026-12')).body.spendingLimit).toEqual({ default: 400000, month: 500000 });
    expect((await dashboard('2027-01')).body.spendingLimit).toEqual({ default: 400000, month: null });
    // Cada usuário tem o seu
    expect((await dashboard('2026-12', other.token)).body.spendingLimit).toEqual({ default: null, month: null });

    await put({ month: '2026-12', amount: null });
    expect((await dashboard('2026-12')).body.spendingLimit).toEqual({ default: 400000, month: null });
  });
});
