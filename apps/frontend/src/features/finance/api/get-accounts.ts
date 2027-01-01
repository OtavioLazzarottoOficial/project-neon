import { z } from 'zod'
import { type Account, accountSchema } from '@/features/finance/types'
import { api } from '@/lib/api-client'

/** Contas do usuário com o saldo de hoje (GET /accounts); na primeira vez o backend cria a "Principal". */
export async function getAccounts(): Promise<Account[]> {
  const response = await api.get('/accounts')
  return z.object({ accounts: z.array(accountSchema) }).parse(response.data).accounts
}
