import { z } from 'zod'
import { type Dashboard, dashboardSchema } from '@/features/finance/types'
import { api } from '@/lib/api-client'

/** Mês do painel, como fica na URL da tela de início (/?month=2026-12). Inválido vira o mês atual. */
export const dashboardSearchSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
})

/** Totais do mês, despesas por categoria e histórico (GET /dashboard). */
export async function getDashboard(month: string): Promise<Dashboard> {
  const response = await api.get('/dashboard', { params: { month } })
  return dashboardSchema.parse(response.data)
}
