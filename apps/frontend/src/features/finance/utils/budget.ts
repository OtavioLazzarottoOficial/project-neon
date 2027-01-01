/** A partir de quanto do limite fica em alerta. */
const WARNING_SHARE = 0.8

export type BudgetStatus = 'ok' | 'warning' | 'over'

/** Quanto do limite foi gasto (0,5 = metade) e o estado: dentro, perto (80%+) ou acima. */
export function budgetStatus(spent: number, limit: number) {
  const share = spent / limit
  const status: BudgetStatus = share > 1 ? 'over' : share >= WARNING_SHARE ? 'warning' : 'ok'
  return { share, status }
}
