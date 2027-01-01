import { Account } from '@/modules/finance/domain/enterprise/entities/account';

export abstract class AccountsRepository {
  abstract findById(id: string): Promise<Account | null>;
  /** Conta do usuário com esse nome, ignorando maiúsculas e minúsculas. */
  abstract findByName(userId: string, name: string): Promise<Account | null>;
  /** Contas do usuário, em ordem de criação. */
  abstract findManyByUserId(userId: string): Promise<Account[]>;
  abstract create(account: Account): Promise<void>;
  abstract save(account: Account): Promise<void>;
  abstract delete(account: Account): Promise<void>;
}
