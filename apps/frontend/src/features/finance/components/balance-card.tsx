import type { ReactNode } from 'react'
import type { CategoryColor } from '@/features/finance/types'
import { balanceCardGradients, balanceCardText } from '@/features/finance/utils/category-colors'
import { formatMoney } from '@/features/finance/utils/money'
import { cn } from '@/lib/utils'

interface BalanceCardProps {
  /** Cor da conta, ou "aurora" para o saldo de todas as contas. */
  color: CategoryColor | 'aurora'
  /** Rótulo acima do valor ("Seu saldo", "Fatura em aberto"). */
  label: string
  /** Em centavos. */
  value: number
  /** Valor negativo em vermelho (não no cartão de crédito, onde a fatura aparece sem sinal). */
  highlightNegative?: boolean
  /** Canto de cima à esquerda: nome da conta ou título. */
  title: ReactNode
  /** Canto de cima à direita: menu de ações ou link. */
  action?: ReactNode
  /** Linha de baixo, abaixo do valor (tipo da conta, quantas contas...). */
  footer?: ReactNode
  className?: string
}

/** Cartão colorido com o saldo em destaque, para o painel e a página de contas. */
export function BalanceCard({
  color,
  label,
  value,
  highlightNegative = true,
  title,
  action,
  footer,
  className,
}: BalanceCardProps) {
  return (
    <section
      className={cn(
        'relative flex min-h-44 flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-linear-to-br p-5 shadow-sm',
        balanceCardGradients[color],
        balanceCardText.base,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 font-medium">{title}</div>
        {action}
      </div>
      <div className="grid gap-1">
        <span className={cn('text-sm', balanceCardText.muted)}>{label}</span>
        <span
          className={cn(
            'text-3xl font-semibold tracking-tight tabular-nums',
            highlightNegative && value < 0 && balanceCardText.negative,
          )}
        >
          {formatMoney(value)}
        </span>
        {footer && <span className={cn('text-sm', balanceCardText.muted)}>{footer}</span>}
      </div>
    </section>
  )
}
