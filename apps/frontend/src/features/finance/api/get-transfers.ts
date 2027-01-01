import { z } from 'zod'
import { type Transfer, transferSchema } from '@/features/finance/types'
import { api } from '@/lib/api-client'

/** Transferências do mês (GET /transfers), da mais nova para a mais antiga. */
export async function getTransfers(month: string): Promise<Transfer[]> {
  const response = await api.get('/transfers', { params: { month } })
  return z.object({ transfers: z.array(transferSchema) }).parse(response.data).transfers
}
