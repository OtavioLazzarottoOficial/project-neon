import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeAccount } from '@test/finance/factories/make-account';
import { makeCategory } from '@test/finance/factories/make-category';
import { makeTransaction } from '@test/finance/factories/make-transaction';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { DEFAULT_CATEGORIES } from '@/modules/finance/domain/application/utils/default-categories';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';
import { User } from '@/modules/identity/domain/enterprise/entities/user';
import { PrismaAccountMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-account-mapper';
import { PrismaCategoryMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-category-mapper';
import { PrismaTransactionMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-transaction-mapper';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

async function createUser() {
  const user = makeUser();
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  return { user, token: `Bearer ${await makeAccessToken(user)}` };
}

async function createCategory(user: User, override: Parameters<typeof makeCategory>[0] = {}) {
  const category = makeCategory({ userId: user.id, ...override });
  await prisma.category.create({ data: PrismaCategoryMapper.toPrisma(category) });
  return category;
}

describe('Categories (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[GET] /categories should create the default categories on the first access', async () => {
    const { token } = await createUser();

    const response = await request(app).get('/categories').set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.categories).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(response.body.categories[0]).toEqual({
      id: expect.any(String),
      name: expect.any(String),
      type: 'EXPENSE',
      color: expect.any(String),
      monthlyBudget: null,
    });

    const again = await request(app).get('/categories').set('Authorization', token);
    expect(again.body.categories).toEqual(response.body.categories);
  });

  it('[GET] /categories should require authentication', async () => {
    const response = await request(app).get('/categories');
    expect(response.status).toBe(401);
  });

  it('[POST] /categories should create a category, and refuse a repeated name', async () => {
    const { token } = await createUser();
    const body = { name: 'Pets', type: 'EXPENSE', color: 'amber' };

    const created = await request(app).post('/categories').set('Authorization', token).send(body);
    const repeated = await request(app).post('/categories').set('Authorization', token).send({ ...body, name: 'pets' });
    const invalid = await request(app).post('/categories').set('Authorization', token).send({ name: '', type: 'X', color: 'gold' });

    expect(created.status).toBe(201);
    expect(created.body.category).toMatchObject(body);
    expect(repeated.status).toBe(409);
    expect(invalid.status).toBe(400);
    expect(Object.keys(invalid.body.errors)).toEqual(expect.arrayContaining(['name', 'type', 'color']));
  });

  it('[PUT] /categories/:id should edit only own categories', async () => {
    const { user, token } = await createUser();
    const { user: other } = await createUser();
    const mine = await createCategory(user, { name: 'Pets' });
    const foreign = await createCategory(other);

    const edited = await request(app)
      .put(`/categories/${mine.id.toString()}`)
      .set('Authorization', token)
      .send({ name: 'Animais', color: 'teal' });
    const notMine = await request(app)
      .put(`/categories/${foreign.id.toString()}`)
      .set('Authorization', token)
      .send({ name: 'X', color: 'teal' });

    expect(edited.status).toBe(200);
    expect(edited.body.category).toMatchObject({ name: 'Animais', color: 'teal', type: 'EXPENSE' });
    expect(notMine.status).toBe(404);
  });

  it('[PUT] /categories/:id should set and remove the monthly budget of expense categories only', async () => {
    const { user, token } = await createUser();
    const expense = await createCategory(user, { name: 'Mercado' });
    const income = await createCategory(user, { name: 'Salário', type: TransactionType.INCOME });
    const put = (id: string, body: object) => request(app).put(`/categories/${id}`).set('Authorization', token).send(body);

    const set = await put(expense.id.toString(), { name: 'Mercado', color: 'green', monthlyBudget: 150000 });
    const kept = await put(expense.id.toString(), { name: 'Mercado', color: 'teal' });
    const removed = await put(expense.id.toString(), { name: 'Mercado', color: 'teal', monthlyBudget: null });
    const onIncome = await put(income.id.toString(), { name: 'Salário', color: 'green', monthlyBudget: 1000 });
    const negative = await put(expense.id.toString(), { name: 'Mercado', color: 'green', monthlyBudget: -5 });

    expect(set.body.category.monthlyBudget).toBe(150000);
    expect(kept.body.category.monthlyBudget).toBe(150000);
    expect(removed.body.category.monthlyBudget).toBeNull();
    expect(onIncome.status).toBe(400);
    expect(onIncome.body.errors).toHaveProperty('monthlyBudget');
    expect(negative.status).toBe(400);
  });

  it('[DELETE] /categories/:id should refuse a category in use and delete an unused one', async () => {
    const { user, token } = await createUser();
    const used = await createCategory(user, { name: 'Usada' });
    const unused = await createCategory(user, { name: 'Livre' });
    const account = makeAccount({ userId: user.id });
    await prisma.account.create({ data: PrismaAccountMapper.toPrisma(account) });
    await prisma.transaction.create({
      data: PrismaTransactionMapper.toPrisma(
        makeTransaction({ userId: user.id, categoryId: used.id, accountId: account.id }),
      ),
    });

    const inUse = await request(app).delete(`/categories/${used.id.toString()}`).set('Authorization', token);
    const deleted = await request(app).delete(`/categories/${unused.id.toString()}`).set('Authorization', token);
    const missing = await request(app).delete(`/categories/${randomUUID()}`).set('Authorization', token);

    expect(inUse.status).toBe(409);
    expect(deleted.status).toBe(204);
    expect(missing.status).toBe(404);
    expect(await prisma.category.count({ where: { userId: user.id.toString() } })).toBe(1);
  });
});
