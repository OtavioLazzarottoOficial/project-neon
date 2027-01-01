import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';

export class InMemoryAccountsRepository implements AccountsRepository {
  public items: Account[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findByName(userId: string, name: string) {
    return this.items.find((item) => item.isOwnedBy(userId) && item.name.toLowerCase() === name.toLowerCase()) ?? null;
  }

  async findManyByUserId(userId: string) {
    return this.items.filter((item) => item.isOwnedBy(userId));
  }

  async create(account: Account) {
    this.items.push(account);
  }

  async save(account: Account) {
    const index = this.items.findIndex((item) => item.id.equals(account.id));
    this.items[index] = account;
  }

  async delete(account: Account) {
    this.items = this.items.filter((item) => !item.id.equals(account.id));
  }
}
