import { api } from '@/lib/api-client'

/** Desfaz uma transferência (DELETE /transfers/:id). */
export async function deleteTransfer(id: string) {
  await api.delete(`/transfers/${id}`)
}
