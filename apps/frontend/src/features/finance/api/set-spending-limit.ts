import { api } from '@/lib/api-client'

/**
 * Define o limite de gastos total (PUT /spending-limit), em centavos; null tira.
 * Com `month` ("2026-12"), vale só nesse mês, no lugar do limite de todo mês.
 */
export async function setSpendingLimit(data: { month?: string; amount: number | null }) {
  await api.put('/spending-limit', data)
}
