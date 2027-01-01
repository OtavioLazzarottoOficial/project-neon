import { faker } from '@faker-js/faker';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Category, CategoryProps } from '@/modules/finance/domain/enterprise/entities/category';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export function makeCategory(override: Partial<CategoryProps> = {}, id?: UniqueEntityID) {
  return Category.create(
    {
      userId: new UniqueEntityID(),
      name: faker.commerce.department(),
      type: TransactionType.EXPENSE,
      color: 'indigo',
      ...override,
    },
    id,
  );
}
