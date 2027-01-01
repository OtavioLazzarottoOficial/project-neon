import { faker } from '@faker-js/faker';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Account, AccountProps } from '@/modules/finance/domain/enterprise/entities/account';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';

export function makeAccount(override: Partial<AccountProps> = {}, id?: UniqueEntityID) {
  return Account.create(
    {
      userId: new UniqueEntityID(),
      name: faker.company.name(),
      type: AccountType.CHECKING,
      color: 'indigo',
      ...override,
    },
    id,
  );
}
