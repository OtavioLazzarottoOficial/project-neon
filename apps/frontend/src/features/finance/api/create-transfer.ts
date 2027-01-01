import { api } from '@/lib/api-client'

export interface CreateTransferData {
  fromAccountId: string
  toAccountId: string
  /** Em centavos. */
  amount: number
  /** "2026-12-29" */
  date: string
  description: string
}

/** Move dinheiro entre duas contas (POST /transfers). Não conta como despesa nem receita. */
export async function createTransfer(data: CreateTransferData) {
  await api.post('/transfers', data)
}
