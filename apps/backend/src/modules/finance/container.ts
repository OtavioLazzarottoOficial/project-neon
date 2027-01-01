import type { DependencyContainer } from 'tsyringe';
import { token } from '@/infra/container/token';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { SpendingLimitsRepository } from '@/modules/finance/domain/application/repositories/spending-limits-repository';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';
import { TransfersRepository } from '@/modules/finance/domain/application/repositories/transfers-repository';
import { PrismaAccountsRepository } from '@/modules/finance/infra/database/prisma/repositories/prisma-accounts-repository';
import { PrismaCategoriesRepository } from '@/modules/finance/infra/database/prisma/repositories/prisma-categories-repository';
import { PrismaRecurrencesRepository } from '@/modules/finance/infra/database/prisma/repositories/prisma-recurrences-repository';
import { PrismaSpendingLimitsRepository } from '@/modules/finance/infra/database/prisma/repositories/prisma-spending-limits-repository';
import { PrismaTransactionsRepository } from '@/modules/finance/infra/database/prisma/repositories/prisma-transactions-repository';
import { PrismaTransfersRepository } from '@/modules/finance/infra/database/prisma/repositories/prisma-transfers-repository';

export function registerFinanceModule(container: DependencyContainer) {
  container.registerSingleton(token(CategoriesRepository), PrismaCategoriesRepository);
  container.registerSingleton(token(TransactionsRepository), PrismaTransactionsRepository);
  container.registerSingleton(token(RecurrencesRepository), PrismaRecurrencesRepository);
  container.registerSingleton(token(AccountsRepository), PrismaAccountsRepository);
  container.registerSingleton(token(TransfersRepository), PrismaTransfersRepository);
  container.registerSingleton(token(SpendingLimitsRepository), PrismaSpendingLimitsRepository);
}
