import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';

/** Receitas e despesas de cada conta, em centavos. */
export type TransactionTotalsByAccount = Map<string, { income: number; expense: number }>;

export interface FindTransactionsByPeriodParams {
  userId: string;
  /** Início do período (inclusive). */
  from: Date;
  /** Fim do período (exclusive). */
  to: Date;
}

export abstract class TransactionsRepository {
  abstract findById(id: string): Promise<Transaction | null>;
  /** Lançamentos do usuário no período, do mais novo para o mais antigo. */
  abstract findManyByPeriod(params: FindTransactionsByPeriodParams): Promise<Transaction[]>;
  abstract countByCategoryId(categoryId: string): Promise<number>;
  abstract countByAccountId(accountId: string): Promise<number>;
  /** Totais por conta dos lançamentos do usuário até a data (inclusive). */
  abstract sumByAccount(userId: string, until: Date): Promise<TransactionTotalsByAccount>;
  /** Ignora lançamento de recorrência que já existe na mesma data (gerado por outra requisição). */
  abstract createMany(transactions: Transaction[]): Promise<void>;
  abstract save(transaction: Transaction): Promise<void>;
  abstract delete(transaction: Transaction): Promise<void>;
  /** Apaga todas as parcelas de uma compra. */
  abstract deleteManyByInstallmentGroupId(userId: string, groupId: string): Promise<void>;
}
