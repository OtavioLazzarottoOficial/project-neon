import { z } from 'zod'
import {
  type MonthSummary,
  type Transaction,
  monthSummarySchema,
  transactionSchema,
  transactionTypeSchema,
} from '@/features/finance/types'
import { api } from '@/lib/api-client'

/**
 * Mês e filtros da lista, como ficam na URL (/transactions?month=2026-12&type=EXPENSE).
 * Valores inválidos viram "sem filtro" (e o mês vira o atual, na rota).
 */
export const transactionsSearchSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
  type: transactionTypeSchema.optional().catch(undefined),
  categoryId: z.uuid().optional().catch(undefined),
  accountId: z.uuid().optional().catch(undefined),
})

export type TransactionsSearch = z.infer<typeof transactionsSearchSchema>

export interface TransactionsMonth {
  transactions: Transaction[]
  /** Totais do mês inteiro, sem considerar os filtros. */
  summary: MonthSummary
}

/** Lançamentos do mês (GET /transactions), do mais novo para o mais antigo. */
export async function getTransactions(
  month: string,
  { type, categoryId, accountId }: Omit<TransactionsSearch, 'month'> = {},
): Promise<TransactionsMonth> {
  const response = await api.get('/transactions', { params: { month, type, categoryId, accountId } })
  return z
    .object({ transactions: z.array(transactionSchema), summary: monthSummarySchema })
    .parse(response.data)
}
