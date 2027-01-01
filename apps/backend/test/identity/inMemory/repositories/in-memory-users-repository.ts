import {
  FindManyUsersParams,
  USERS_PER_PAGE,
  UsersRepository,
} from '@/modules/identity/domain/application/repositories/users-repository';
import { Roles, User } from '@/modules/identity/domain/enterprise/entities/user';

export class InMemoryUsersRepository implements UsersRepository {
  public items: User[] = [];

  async findByEmail(email: string) {
    return this.items.find((user) => user.email === email) ?? null;
  }

  async findById(id: string) {
    return this.items.find((user) => user.id.toString() === id) ?? null;
  }

  async findMany({ page, search, role, active }: FindManyUsersParams) {
    const term = search?.toLowerCase();

    const filtered = this.items
      .filter(
        (user) => !term || user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term),
      )
      .filter((user) => role === undefined || user.roles === role)
      .filter((user) => active === undefined || user.active === active)
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      users: filtered.slice((page - 1) * USERS_PER_PAGE, page * USERS_PER_PAGE),
      total: filtered.length,
    };
  }

  async countActiveAdmins() {
    return this.items.filter((user) => user.active && user.roles === Roles.ADMIN).length;
  }

  async create(user: User) {
    this.items.push(user);
  }

  async save(user: User) {
    const index = this.items.findIndex((item) => item.id.equals(user.id));

    if (index >= 0) {
      this.items[index] = user;
    }
  }

  async delete(user: User) {
    this.items = this.items.filter((item) => !item.id.equals(user.id));
  }
}
