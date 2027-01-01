import { api } from '@/lib/api-client'

/** Apaga um lançamento (DELETE /transactions/:id); com scope "all", todas as parcelas da compra. */
export async function deleteTransaction(id: string, scope: 'single' | 'all' = 'single') {
  await api.delete(`/transactions/${id}`, { params: { scope } })
}
