import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';

/** A conta, se existir e for do usuário; senão null (conta de outro usuário é tratada como inexistente). */
export async function findOwnedAccount(
  accountsRepository: AccountsRepository,
  userId: string,
  accountId: string,
): Promise<Account | null> {
  const account = await accountsRepository.findById(accountId);
  return account && account.isOwnedBy(userId) ? account : null;
}
