import type { AccountData } from '@/features/finance/api/create-account'
import { api } from '@/lib/api-client'

/** Edita uma conta (PUT /accounts/:id). 409: já existe outra com esse nome. */
export async function updateAccount(id: string, data: AccountData) {
  await api.put(`/accounts/${id}`, data)
}
