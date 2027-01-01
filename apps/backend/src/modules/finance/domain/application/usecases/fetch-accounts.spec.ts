import { makeAccount } from '@test/finance/factories/make-account';
import { makeTransaction } from '@test/finance/factories/make-transaction';
import { makeTransfer } from '@test/finance/factories/make-transfer';
import { InMemoryAccountsRepository } from '@test/finance/inMemory/repositories/in-memory-accounts-repository';
import { InMemoryTransactionsRepository } from '@test/finance/inMemory/repositories/in-memory-transactions-repository';
import { InMemoryTransfersRepository } from '@test/finance/inMemory/repositories/in-memory-transfers-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { FetchAccountsUseCase } from '@/modules/finance/domain/application/usecases/fetch-accounts';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

let accountsRepository: InMemoryAccountsRepository;
let transactionsRepository: InMemoryTransactionsRepository;
let transfersRepository: InMemoryTransfersRepository;
let sut: FetchAccountsUseCase;
const userId = new UniqueEntityID('user-1');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Fetch Accounts', () => {
  beforeEach(() => {
    accountsRepository = new InMemoryAccountsRepository();
    transactionsRepository = new InMemoryTransactionsRepository();
    transfersRepository = new InMemoryTransfersRepository();
    sut = new FetchAccountsUseCase(accountsRepository, transactionsRepository, transfersRepository);
  });

  it('should create the Principal account for a user without accounts', async () => {
    const result = await sut.execute({ userId: 'user-1', today: day('2026-12-29') });

    expect(result.value.accounts).toHaveLength(1);
    expect(result.value.accounts[0]).toMatchObject({ balance: 0 });
    expect(result.value.accounts[0].account).toMatchObject({ name: 'Principal', type: AccountType.CHECKING });
  });

  it('should compute each balance with transactions and transfers until today', async () => {
    const bank = makeAccount({ userId, initialBalance: 100000 });
    const wallet = makeAccount({ userId, type: AccountType.CASH });
    const card = makeAccount({ userId, type: AccountType.CREDIT_CARD });
    const foreign = makeAccount();
    accountsRepository.items.push(bank, wallet, card, foreign);

    transactionsRepository.items.push(
      makeTransaction({ userId, accountId: bank.id, type: TransactionType.INCOME, amount: 500000 }),
      makeTransaction({ userId, accountId: bank.id, amount: 30000 }),
      makeTransaction({ userId, accountId: card.id, amount: 45000 }),
      // Depois de hoje: ainda não conta no saldo
      makeTransaction({ userId, accountId: bank.id, amount: 99999, date: day('2027-01-10') }),
      // De outro usuário, na mesma conta por engano: não conta
      makeTransaction({ accountId: bank.id, amount: 77777 }),
    );
    transfersRepository.items.push(
      makeTransfer({ userId, fromAccountId: bank.id, toAccountId: wallet.id, amount: 20000 }),
      // Pagamento da fatura
      makeTransfer({ userId, fromAccountId: bank.id, toAccountId: card.id, amount: 45000 }),
    );

    const result = await sut.execute({ userId: 'user-1', today: day('2026-12-29') });

    const balances = result.value.accounts.map(({ account, balance }) => [account.id.toString(), balance]);
    expect(balances).toEqual([
      [bank.id.toString(), 100000 + 500000 - 30000 - 20000 - 45000],
      [wallet.id.toString(), 20000],
      [card.id.toString(), 0],
    ]);
  });
});
