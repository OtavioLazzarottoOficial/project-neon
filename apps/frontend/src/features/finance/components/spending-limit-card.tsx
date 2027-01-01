import { useRouter } from '@tanstack/react-router'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BudgetBar, BudgetStatusText } from '@/features/finance/components/budget-status'
import { SpendingLimitDialog } from '@/features/finance/components/spending-limit-dialog'
import type { Dashboard } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { formatMonth } from '@/features/finance/utils/month'
import { effectiveSpendingLimit } from '@/features/finance/utils/spending-limit'

interface SpendingLimitCardProps {
  /** Mês do painel, "2026-12". */
  month: string
  summary: Dashboard['summary']
  spendingLimit: Dashboard['spendingLimit']
}

/** Quanto já foi gasto do limite total do mês (todas as despesas somadas). */
export function SpendingLimitCard({ month, summary, spendingLimit }: SpendingLimitCardProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const limit = effectiveSpendingLimit(spendingLimit)
  const spent = summary.expense

  const dialog = (
    <SpendingLimitDialog
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      month={month}
      spendingLimit={spendingLimit}
      income={summary.income}
      onSaved={() => router.invalidate()}
    />
  )

  if (limit === null) {
    return (
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1">
            <CardTitle>Limite de gastos do mês</CardTitle>
            <CardDescription>
              Defina quanto quer gastar no máximo por mês (ex.: ganha R$ 5.500 e quer gastar até R$ 4.000).
            </CardDescription>
          </div>
          <Button variant="outline" onClick={() => setDialogOpen(true)}>
            Definir limite
          </Button>
        </CardHeader>
        {dialog}
      </Card>
    )
  }

  // Quanto sobra das receitas se gastar só o limite
  const saving = summary.income - limit

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>Limite de gastos do mês</CardTitle>
          <CardDescription>
            {spendingLimit.month !== null ? (
              <span className="first-letter:uppercase">Limite só de {formatMonth(month)}.</span>
            ) : (
              'Limite de todo mês.'
            )}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
          <Pencil />
          Editar limite
        </Button>
      </CardHeader>
      <CardContent className="grid gap-2">
        <p className="text-muted-foreground tabular-nums">
          <span className="text-xl font-semibold text-foreground">{formatMoney(spent)}</span> de {formatMoney(limit)}
        </p>
        <BudgetBar spent={spent} limit={limit} label="Gastos do mês" className="h-2.5" />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <BudgetStatusText spent={spent} limit={limit} className="text-sm" />
          {summary.income > 0 && saving > 0 && (
            <span className="text-xs text-muted-foreground tabular-nums">
              Com as receitas de {formatMoney(summary.income)}, o limite deixa {formatMoney(saving)} para guardar.
            </span>
          )}
        </div>
      </CardContent>
      {dialog}
    </Card>
  )
}
