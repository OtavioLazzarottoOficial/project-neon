import { Transfer } from '@/modules/finance/domain/enterprise/entities/transfer';

/** Quanto entrou e saiu de cada conta por transferências, em centavos. */
export type TransferTotalsByAccount = Map<string, { in: number; out: number }>;

export abstract class TransfersRepository {
  abstract findById(id: string): Promise<Transfer | null>;
  /** Transferências do usuário no período [from, to), da mais nova para a mais antiga. */
  abstract findManyByPeriod(params: { userId: string; from: Date; to: Date }): Promise<Transfer[]>;
  abstract countByAccountId(accountId: string): Promise<number>;
  /** Totais por conta das transferências do usuário até a data (inclusive). */
  abstract sumByAccount(userId: string, until: Date): Promise<TransferTotalsByAccount>;
  abstract create(transfer: Transfer): Promise<void>;
  abstract delete(transfer: Transfer): Promise<void>;
}
