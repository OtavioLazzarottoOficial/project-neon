import { User } from '@/modules/identity/domain/enterprise/entities/user';

export class UserPresenter {
  static toHTTP(user: User) {
    return {
      id: user.id.toString(),
      name: user.name,
      email: user.email,
      roles: user.roles,
      active: user.active,
      createdAt: user.createdAt,
    };
  }
}
