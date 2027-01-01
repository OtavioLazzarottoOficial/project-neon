import { AlertTriangle, CircleCheck, OctagonAlert } from 'lucide-react'
import { type BudgetStatus, budgetStatus } from '@/features/finance/utils/budget'
import { formatMoney } from '@/features/finance/utils/money'
import { cn } from '@/lib/utils'

const statusStyles: Record<BudgetStatus, { bar: string; icon: typeof CircleCheck; iconClass: string }> = {
  ok: { bar: 'bg-positive', icon: CircleCheck, iconClass: 'text-positive' },
  warning: { bar: 'bg-warning', icon: AlertTriangle, iconClass: 'text-warning' },
  over: { bar: 'bg-destructive', icon: OctagonAlert, iconClass: 'text-destructive' },
}

/** Barra do quanto já foi gasto do limite, na cor do estado. */
export function BudgetBar({ spent, limit, label, className }: { spent: number; limit: number; label: string; className?: string }) {
  const { share, status } = budgetStatus(spent, limit)
  return (
    <span
      role="progressbar"
      aria-label={`${label}: ${Math.round(share * 100)}% do limite`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.round(share * 100))}
      className={cn('block h-2 overflow-hidden rounded-full bg-muted', className)}
    >
      <span className={cn('block h-full rounded-r-[4px]', statusStyles[status].bar)} style={{ width: `${Math.min(share, 1) * 100}%` }} />
    </span>
  )
}

/** "Restam R$ X" ou "Passou R$ X do limite", com ícone (nunca só a cor). */
export function BudgetStatusText({ spent, limit, className }: { spent: number; limit: number; className?: string }) {
  const { status } = budgetStatus(spent, limit)
  const { icon: Icon, iconClass } = statusStyles[status]
  return (
    <span className={cn('flex items-center gap-1.5 text-xs text-muted-foreground', status === 'over' && 'text-destructive', className)}>
      <Icon aria-hidden className={cn('size-3.5', iconClass)} />
      {status === 'over'
        ? `Passou ${formatMoney(spent - limit)} do limite`
        : `Restam ${formatMoney(limit - spent)}${status === 'warning' ? ' · perto do limite' : ''}`}
    </span>
  )
}
