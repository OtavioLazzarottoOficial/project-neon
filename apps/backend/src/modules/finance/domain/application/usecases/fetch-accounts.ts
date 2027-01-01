import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { TransfersRepository } from '@/modules/finance/domain/application/repositories/transfers-repository';
import { DEFAULT_ACCOUNT } from '@/modules/finance/domain/application/utils/default-account';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';

interface FetchAccountsUseCaseRequest {
  userId: string;
  /** Saldo considerando o que aconteceu até este dia (inclusive). */
  today: Date;
}

export interface AccountWithBalance {
  account: Account;
  /** Saldo inicial + receitas − despesas + transferências recebidas − enviadas, até hoje. */
  balance: number;
}

type FetchAccountsUseCaseResponse = Either<never, { accounts: AccountWithBalance[] }>;

@injectable()
export class FetchAccountsUseCase {
  constructor(
    private accountsRepository: AccountsRepository,
    private transactionsRepository: TransactionsRepository,
    private transfersRepository: TransfersRepository,
  ) {}

  async execute({ userId, today }: FetchAccountsUseCaseRequest): Promise<FetchAccountsUseCaseResponse> {
    let accounts = await this.accountsRepository.findManyByUserId(userId);

    // Usuário sem nenhuma conta (conta nova): começa com a Principal
    if (accounts.length === 0) {
      await this.accountsRepository.create(Account.create({ ...DEFAULT_ACCOUNT, userId: new UniqueEntityID(userId) }));
      accounts = await this.accountsRepository.findManyByUserId(userId);
    }

    const [transactionTotals, transferTotals] = await Promise.all([
      this.transactionsRepository.sumByAccount(userId, today),
      this.transfersRepository.sumByAccount(userId, today),
    ]);

    return right({
      accounts: accounts.map((account) => {
        const id = account.id.toString();
        const transactions = transactionTotals.get(id) ?? { income: 0, expense: 0 };
        const transfers = transferTotals.get(id) ?? { in: 0, out: 0 };
        return {
          account,
          balance: account.initialBalance + transactions.income - transactions.expense + transfers.in - transfers.out,
        };
      }),
    });
  }
}
