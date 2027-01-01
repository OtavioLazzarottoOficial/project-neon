import type { AccountType, CategoryColor } from '@/features/finance/types'
import { api } from '@/lib/api-client'

export interface AccountData {
  name: string
  type: AccountType
  color: CategoryColor
  /** Saldo quando a conta começou a ser usada aqui, em centavos (negativo = devendo). */
  initialBalance: number
}

/** Cria uma conta (POST /accounts). 409: já existe uma com esse nome. */
export async function createAccount(data: AccountData) {
  await api.post('/accounts', data)
}
