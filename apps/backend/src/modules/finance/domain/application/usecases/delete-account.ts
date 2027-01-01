import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { TransfersRepository } from '@/modules/finance/domain/application/repositories/transfers-repository';
import { AccountInUseError } from '@/modules/finance/domain/application/usecases/errors/account-in-use-error';
import { findOwnedAccount } from '@/modules/finance/domain/application/utils/owned-account';

/** Apaga uma conta sem uso. Com lançamentos, recorrências ou transferências, recusa. */
@injectable()
export class DeleteAccountUseCase {
  constructor(
    private accountsRepository: AccountsRepository,
    private transactionsRepository: TransactionsRepository,
    private recurrencesRepository: RecurrencesRepository,
    private transfersRepository: TransfersRepository,
  ) {}

  async execute({ userId, accountId }: { userId: string; accountId: string }): Promise<
    Either<ResourceNotFoundError | AccountInUseError, null>
  > {
    const account = await findOwnedAccount(this.accountsRepository, userId, accountId);
    if (!account) return left(new ResourceNotFoundError());

    const uses = await Promise.all([
      this.transactionsRepository.countByAccountId(accountId),
      this.recurrencesRepository.countByAccountId(accountId),
      this.transfersRepository.countByAccountId(accountId),
    ]);
    if (uses.some((count) => count > 0)) return left(new AccountInUseError());

    await this.accountsRepository.delete(account);
    return right(null);
  }
}
