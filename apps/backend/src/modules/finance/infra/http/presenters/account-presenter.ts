import { Account } from '@/modules/finance/domain/enterprise/entities/account';

export class AccountPresenter {
  /** `balance`: saldo até hoje, em centavos (só na listagem). */
  static toHTTP(account: Account, balance?: number) {
    return {
      id: account.id.toString(),
      name: account.name,
      type: account.type,
      color: account.color,
      /** Em centavos; pode ser negativo. */
      initialBalance: account.initialBalance,
      ...(balance !== undefined && { balance }),
    };
  }
}
