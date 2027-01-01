import type { TransactionType } from '@/features/finance/types'
import { api } from '@/lib/api-client'

export interface CreateTransactionData {
  type: TransactionType
  categoryId: string
  /** Conta de onde sai (despesa) ou para onde vai (receita) o dinheiro. */
  accountId: string
  description: string
  /** Valor total em centavos; parcelado, o backend divide entre as parcelas. */
  amount: number
  /** "2026-12-29": data do lançamento ou da primeira parcela. */
  date: string
  installments: number
}

/** Cria um lançamento ou uma compra parcelada (POST /transactions). */
export async function createTransaction(data: CreateTransactionData) {
  await api.post('/transactions', data)
}
