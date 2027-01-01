import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { AccountAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/account-already-exists-error';
import { findOwnedAccount } from '@/modules/finance/domain/application/utils/owned-account';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';

interface EditAccountUseCaseRequest {
  userId: string;
  accountId: string;
  name: string;
  type: AccountType;
  color: CategoryColor;
  initialBalance: number;
}

@injectable()
export class EditAccountUseCase {
  constructor(private accountsRepository: AccountsRepository) {}

  async execute(
    request: EditAccountUseCaseRequest,
  ): Promise<Either<ResourceNotFoundError | AccountAlreadyExistsError, { account: Account }>> {
    const { userId, accountId, name, type, color, initialBalance } = request;

    const account = await findOwnedAccount(this.accountsRepository, userId, accountId);
    if (!account) return left(new ResourceNotFoundError());

    const sameName = await this.accountsRepository.findByName(userId, name);
    if (sameName && !sameName.id.equals(account.id)) {
      return left(new AccountAlreadyExistsError(name));
    }

    account.update({ name, type, color, initialBalance });
    await this.accountsRepository.save(account);

    return right({ account });
  }
}
