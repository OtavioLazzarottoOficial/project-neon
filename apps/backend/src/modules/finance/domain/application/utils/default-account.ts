import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';

/** Conta criada para quem ainda não tem nenhuma (no primeiro GET /accounts). */
export const DEFAULT_ACCOUNT = { name: 'Principal', type: AccountType.CHECKING, color: 'indigo' } as const;
