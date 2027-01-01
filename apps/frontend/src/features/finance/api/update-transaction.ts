import type { CreateTransactionData } from '@/features/finance/api/create-transaction'
import { api } from '@/lib/api-client'

/** Edita um lançamento (PUT /transactions/:id). Numa compra parcelada, só a parcela escolhida. */
export async function updateTransaction(id: string, data: Omit<CreateTransactionData, 'installments'>) {
  await api.put(`/transactions/${id}`, data)
}
