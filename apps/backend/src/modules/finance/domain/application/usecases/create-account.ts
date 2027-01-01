import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { AccountAlreadyExistsError } from '@/modules/finance/domain/application/usecases/errors/account-already-exists-error';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';

interface CreateAccountUseCaseRequest {
  userId: string;
  name: string;
  type: AccountType;
  color: CategoryColor;
  initialBalance: number;
}

@injectable()
export class CreateAccountUseCase {
  constructor(private accountsRepository: AccountsRepository) {}

  async execute(request: CreateAccountUseCaseRequest): Promise<Either<AccountAlreadyExistsError, { account: Account }>> {
    const { userId, name, type, color, initialBalance } = request;

    if (await this.accountsRepository.findByName(userId, name)) {
      return left(new AccountAlreadyExistsError(name));
    }

    const account = Account.create({ userId: new UniqueEntityID(userId), name, type, color, initialBalance });
    await this.accountsRepository.create(account);

    return right({ account });
  }
}
