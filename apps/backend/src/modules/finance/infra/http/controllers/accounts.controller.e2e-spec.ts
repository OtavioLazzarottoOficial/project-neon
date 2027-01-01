import request from 'supertest';
import type { Express } from 'express';
import { makeAccessToken } from '@test/identity/factories/make-access-token';
import { makeCategory } from '@test/finance/factories/make-category';
import { makeUser } from '@test/identity/factories/make-user';
import { setupE2E } from '@test/setup-e2e';
import { addMonths, today } from '@/modules/finance/domain/application/utils/calendar';
import { PrismaCategoryMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-category-mapper';
import { PrismaUserMapper } from '@/modules/identity/infra/database/prisma/mappers/prisma-user-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

let app: Express;
let prisma: PrismaService;
let teardown: () => Promise<void>;

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

async function createUser() {
  const user = makeUser();
  await prisma.user.create({ data: PrismaUserMapper.toPrisma(user) });
  const expense = makeCategory({ userId: user.id, name: 'Mercado' });
  await prisma.category.create({ data: PrismaCategoryMapper.toPrisma(expense) });
  return { token: `Bearer ${await makeAccessToken(user)}`, expenseId: expense.id.toString() };
}

describe('Accounts and transfers (e2e)', () => {
  beforeAll(async () => {
    ({ app, prisma, teardown } = await setupE2E());
  });

  afterAll(async () => {
    await teardown();
  });

  it('[GET] /accounts should start with the Principal account', async () => {
    const { token } = await createUser();

    const first = await request(app).get('/accounts').set('Authorization', token);
    const second = await request(app).get('/accounts').set('Authorization', token);

    expect(first.status).toBe(200);
    expect(first.body.accounts).toEqual([
      { id: expect.any(String), name: 'Principal', type: 'CHECKING', color: 'indigo', initialBalance: 0, balance: 0 },
    ]);
    // Não cria de novo
    expect(second.body.accounts).toHaveLength(1);
  });

  it('should compute balances with transactions and transfers until today', async () => {
    const { token, expenseId } = await createUser();

    const bank = await request(app)
      .post('/accounts')
      .set('Authorization', token)
      .send({ name: 'Banco', type: 'CHECKING', color: 'indigo', initialBalance: 100000 });
    const card = await request(app)
      .post('/accounts')
      .set('Authorization', token)
      .send({ name: 'Cartão', type: 'CREDIT_CARD', color: 'violet' });
    const bankId = bank.body.account.id;
    const cardId = card.body.account.id;

    const spend = (accountId: string, amount: number, date: string) =>
      request(app)
        .post('/transactions')
        .set('Authorization', token)
        .send({ type: 'EXPENSE', categoryId: expenseId, accountId, description: 'Compra', amount, date });
    await spend(cardId, 30000, isoDay(today()));
    await spend(bankId, 5000, isoDay(today()));
    // Futuro: ainda não entra no saldo
    await spend(bankId, 99900, isoDay(addMonths(today(), 1)));

    const payment = await request(app).post('/transfers').set('Authorization', token).send({
      fromAccountId: bankId,
      toAccountId: cardId,
      amount: 30000,
      date: isoDay(today()),
      description: 'Fatura',
    });

    expect(bank.status).toBe(201);
    expect(card.body.account).toMatchObject({ initialBalance: 0 });
    expect(payment.status).toBe(201);
    expect(payment.body.transfer).toMatchObject({ fromAccountId: bankId, toAccountId: cardId, amount: 30000 });

    const list = await request(app).get('/accounts').set('Authorization', token);
    const balances = Object.fromEntries(list.body.accounts.map((item: { name: string; balance: number }) => [item.name, item.balance]));
    // Já tinha contas: a Principal não é criada
    expect(balances).toEqual({ Banco: 100000 - 5000 - 30000, Cartão: 0 });

    // A transferência não é despesa nem receita do mês
    const month = isoDay(today()).slice(0, 7);
    const transactions = await request(app).get(`/transactions?month=${month}`).set('Authorization', token);
    expect(transactions.body.summary).toMatchObject({ expense: 35000, income: 0 });

    const transfers = await request(app).get(`/transfers?month=${month}`).set('Authorization', token);
    expect(transfers.body.transfers).toHaveLength(1);

    const filtered = await request(app).get(`/transactions?month=${month}&accountId=${cardId}`).set('Authorization', token);
    expect(filtered.body.transactions).toHaveLength(1);
  });

  it('should validate accounts and refuse repeated names', async () => {
    const { token } = await createUser();
    await request(app).post('/accounts').set('Authorization', token).send({ name: 'Carteira', type: 'CASH', color: 'green' });

    const invalid = await request(app)
      .post('/accounts')
      .set('Authorization', token)
      .send({ name: '', type: 'BITCOIN', color: 'rainbow', initialBalance: 1.5 });
    const repeated = await request(app)
      .post('/accounts')
      .set('Authorization', token)
      .send({ name: 'carteira', type: 'CASH', color: 'green' });

    expect(invalid.status).toBe(400);
    expect(Object.keys(invalid.body.errors)).toEqual(expect.arrayContaining(['name', 'type', 'color', 'initialBalance']));
    expect(repeated.status).toBe(409);
    expect(repeated.body.errors).toHaveProperty('name');
  });

  it('should edit and delete only own, unused accounts', async () => {
    const { token, expenseId } = await createUser();
    const other = await createUser();
    const created = await request(app)
      .post('/accounts')
      .set('Authorization', token)
      .send({ name: 'Poupança', type: 'SAVINGS', color: 'teal' });
    const used = await request(app).post('/accounts').set('Authorization', token).send({ name: 'Banco', type: 'CHECKING', color: 'sky' });
    const id = created.body.account.id;
    await request(app).post('/transactions').set('Authorization', token).send({
      type: 'EXPENSE',
      categoryId: expenseId,
      accountId: used.body.account.id,
      description: 'X',
      amount: 100,
      date: '2026-12-01',
    });

    const foreignEdit = await request(app)
      .put(`/accounts/${id}`)
      .set('Authorization', other.token)
      .send({ name: 'X', type: 'CASH', color: 'red', initialBalance: 0 });
    const edited = await request(app)
      .put(`/accounts/${id}`)
      .set('Authorization', token)
      .send({ name: 'Reserva', type: 'INVESTMENT', color: 'amber', initialBalance: 250000 });
    const foreignDelete = await request(app).delete(`/accounts/${id}`).set('Authorization', other.token);
    const inUse = await request(app).delete(`/accounts/${used.body.account.id}`).set('Authorization', token);
    const deleted = await request(app).delete(`/accounts/${id}`).set('Authorization', token);

    expect(foreignEdit.status).toBe(404);
    expect(edited.status).toBe(200);
    expect(edited.body.account).toMatchObject({ name: 'Reserva', type: 'INVESTMENT', initialBalance: 250000 });
    expect(foreignDelete.status).toBe(404);
    expect(inUse.status).toBe(409);
    expect(deleted.status).toBe(204);
  });

  it('should validate transfers and delete only own ones', async () => {
    const { token } = await createUser();
    const other = await createUser();
    const [{ id: principalId }] = (await request(app).get('/accounts').set('Authorization', token)).body.accounts;
    const [{ id: foreignId }] = (await request(app).get('/accounts').set('Authorization', other.token)).body.accounts;
    const wallet = await request(app).post('/accounts').set('Authorization', token).send({ name: 'Carteira', type: 'CASH', color: 'green' });
    const base = { amount: 1000, date: '2026-12-20' };

    const same = await request(app)
      .post('/transfers')
      .set('Authorization', token)
      .send({ ...base, fromAccountId: principalId, toAccountId: principalId });
    const foreign = await request(app)
      .post('/transfers')
      .set('Authorization', token)
      .send({ ...base, fromAccountId: principalId, toAccountId: foreignId });
    const created = await request(app)
      .post('/transfers')
      .set('Authorization', token)
      .send({ ...base, fromAccountId: principalId, toAccountId: wallet.body.account.id });
    const transferId = created.body.transfer.id;

    const foreignDelete = await request(app).delete(`/transfers/${transferId}`).set('Authorization', other.token);
    const deleted = await request(app).delete(`/transfers/${transferId}`).set('Authorization', token);

    expect(same.status).toBe(400);
    expect(same.body.errors).toHaveProperty('toAccountId');
    expect(foreign.status).toBe(400);
    expect(created.body.transfer).toMatchObject({ description: '', date: '2026-12-20' });
    expect(foreignDelete.status).toBe(404);
    expect(deleted.status).toBe(204);
  });
});
