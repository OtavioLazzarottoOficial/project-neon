import { api } from '@/lib/api-client'

/** Apaga uma conta (DELETE /accounts/:id). 409: ela tem lançamentos, recorrências ou transferências. */
export async function deleteAccount(id: string) {
  await api.delete(`/accounts/${id}`)
}
