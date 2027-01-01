import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { MonthSummary } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { cn } from '@/lib/utils'

/** Receitas, despesas e saldo do mês, lado a lado. */
export function MonthSummaryCards({ summary }: { summary: MonthSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <SummaryCard label="Receitas" value={summary.income} tone="positive" />
      <SummaryCard label="Despesas" value={summary.expense} />
      <SummaryCard
        label="Saldo do mês"
        value={summary.balance}
        tone={summary.balance > 0 ? 'positive' : summary.balance < 0 ? 'negative' : undefined}
      />
    </div>
  )
}

function SummaryCard({ label, value, tone }: { label: string; value: number; tone?: 'positive' | 'negative' }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle
          className={cn(
            'text-xl tabular-nums',
            tone === 'positive' && 'text-positive',
            tone === 'negative' && 'text-destructive',
          )}
        >
          {formatMoney(value)}
        </CardTitle>
      </CardHeader>
    </Card>
  )
}
