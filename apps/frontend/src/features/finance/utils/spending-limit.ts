import { toast } from 'sonner'
import { getDashboard } from '@/features/finance/api/get-dashboard'
import type { Dashboard } from '@/features/finance/types'
import { budgetStatus } from '@/features/finance/utils/budget'
import { formatMoney } from '@/features/finance/utils/money'
import { formatMonth } from '@/features/finance/utils/month'

/** Limite que vale no mês: o só do mês, senão o de todo mês (null = sem limite). */
export function effectiveSpendingLimit(spendingLimit: Dashboard['spendingLimit']) {
  return spendingLimit.month ?? spendingLimit.default
}

export interface SpendingLimitAlert {
  /** "warning": chegou a 80% do limite; "over": passou dele. */
  status: 'warning' | 'over'
  limit: number
  spent: number
  /** Quanto do limite foi gasto, em % (arredondado). */
  percent: number
}

/** Se os gastos do mês pedem aviso (perto ou acima do limite); null se não há limite ou está tranquilo. */
export function spendingLimitAlert(dashboard: Pick<Dashboard, 'summary' | 'spendingLimit'>): SpendingLimitAlert | null {
  const limit = effectiveSpendingLimit(dashboard.spendingLimit)
  if (limit === null) return null
  const spent = dashboard.summary.expense
  const { share, status } = budgetStatus(spent, limit)
  if (status === 'ok') return null
  return { status, limit, spent, percent: Math.round(share * 100) }
}

/** Título e texto do aviso, iguais no alerta ao salvar e no painel. */
export function spendingLimitMessage(month: string, alert: SpendingLimitAlert) {
  const monthName = formatMonth(month)
  return alert.status === 'over'
    ? {
        title: `Você passou do limite de gastos de ${monthName}`,
        description: `Gastos de ${formatMoney(alert.spent)} para um limite de ${formatMoney(alert.limit)}: ${formatMoney(alert.spent - alert.limit)} acima.`,
      }
    : {
        title: `Você está perto do limite de gastos de ${monthName}`,
        description: `Já foram ${formatMoney(alert.spent)} de ${formatMoney(alert.limit)} (${alert.percent}%): restam ${formatMoney(alert.limit - alert.spent)}.`,
      }
}

/**
 * Depois de salvar uma despesa: se os gastos do mês chegaram perto do limite (80%) ou passaram dele, avisa.
 * Falha ao conferir não atrapalha o lançamento, que já foi salvo.
 */
export async function warnAboutSpendingLimit(month: string) {
  try {
    const alert = spendingLimitAlert(await getDashboard(month))
    if (!alert) return
    const { title, description } = spendingLimitMessage(month, alert)
    const show = alert.status === 'over' ? toast.error : toast.warning
    show(title, { description, duration: 8000 })
  } catch {
    // Sem aviso: o painel mostra o estado do limite de qualquer forma
  }
}
