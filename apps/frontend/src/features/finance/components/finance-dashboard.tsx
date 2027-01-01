import { useRouter } from '@tanstack/react-router'
import { AlertTriangle, OctagonAlert, Plus } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { AccountsOverview } from '@/features/finance/components/accounts-overview'
import { BudgetOverview } from '@/features/finance/components/budget-overview'
import { ExpensesByCategory } from '@/features/finance/components/expenses-by-category'
import { MonthNavigator } from '@/components/month-navigator'
import { MonthSummaryCards } from '@/features/finance/components/month-summary-cards'
import { MonthlyHistoryChart } from '@/features/finance/components/monthly-history-chart'
import { SpendingLimitCard } from '@/features/finance/components/spending-limit-card'
import { TransactionFormDialog } from '@/features/finance/components/transaction-form-dialog'
import type { Account, Category, Dashboard } from '@/features/finance/types'
import { spendingLimitAlert, spendingLimitMessage } from '@/features/finance/utils/spending-limit'
import { cn } from '@/lib/utils'

interface FinanceDashboardProps {
  /** Título da página (a saudação), ao lado do seletor de mês. */
  heading: ReactNode
  /** Mês mostrado, "2026-12". */
  month: string
  dashboard: Dashboard
  categories: Category[]
  accounts: Account[]
  /** Troca o mês; quem chama guarda na URL. */
  onMonthChange: (month: string) => void
}

/** Painel da tela de início: totais do mês, orçamento, gastos por categoria e os últimos meses. */
export function FinanceDashboard({ heading, month, dashboard, categories, accounts, onMonthChange }: FinanceDashboardProps) {
  const router = useRouter()
  const [formOpen, setFormOpen] = useState(false)
  // Aviso no topo quando os gastos chegam a 80% do limite ou passam dele
  const limitAlert = spendingLimitAlert(dashboard)
  const limitMessage = limitAlert && spendingLimitMessage(month, limitAlert)

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {heading}
        <Button onClick={() => setFormOpen(true)}>
          <Plus />
          Novo lançamento
        </Button>
      </div>

      {limitAlert && (
        <Alert
          variant={limitAlert.status === 'over' ? 'destructive' : 'default'}
          className={cn(limitAlert.status === 'warning' && 'border-warning/60')}
        >
          {limitAlert.status === 'over' ? <OctagonAlert /> : <AlertTriangle className="text-warning!" />}
          <AlertTitle>
            <span className="first-letter:uppercase">{limitMessage!.title}</span>
          </AlertTitle>
          <AlertDescription>{limitMessage!.description} Veja abaixo para onde foi o dinheiro.</AlertDescription>
        </Alert>
      )}

      <AccountsOverview accounts={accounts} />

      <MonthNavigator month={month} onChange={onMonthChange} />

      <MonthSummaryCards summary={dashboard.summary} />

      <SpendingLimitCard month={month} summary={dashboard.summary} spendingLimit={dashboard.spendingLimit} />

      <BudgetOverview expenses={dashboard.expensesByCategory} categories={categories} />

      <div className="grid gap-4 lg:grid-cols-2">
        <ExpensesByCategory month={month} expenses={dashboard.expensesByCategory} categories={categories} />
        <MonthlyHistoryChart month={month} history={dashboard.history} />
      </div>

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categories={categories}
        accounts={accounts}
        onSaved={() => router.invalidate()}
      />
    </div>
  )
}
