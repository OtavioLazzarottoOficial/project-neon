import { faker } from '@faker-js/faker';

import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Roles, User, UserProps } from '@/modules/identity/domain/enterprise/entities/user';

export function makeUser(
  override: Partial<UserProps> = {},
  id?: UniqueEntityID,
) {
  const user = User.create(
    {
      name: faker.person.firstName(),
      email: faker.internet.email(),
      password: faker.internet.password(),
      roles: Roles.EMPLOYEE,
      active: true,
      ...override,
    },
    id,
  );
  return user;
}
