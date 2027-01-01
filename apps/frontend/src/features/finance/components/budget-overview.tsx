import { useRouter } from '@tanstack/react-router'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BudgetBar, BudgetStatusText } from '@/features/finance/components/budget-status'
import { BudgetLimitsDialog } from '@/features/finance/components/budget-limits-dialog'
import { CategoryLabel } from '@/features/finance/components/category-label'
import type { Category, Dashboard } from '@/features/finance/types'
import { budgetStatus } from '@/features/finance/utils/budget'
import { formatMoney } from '@/features/finance/utils/money'

interface BudgetOverviewProps {
  expenses: Dashboard['expensesByCategory']
  categories: Category[]
}

/** Quanto já foi gasto do limite mensal de cada categoria que tem um. */
export function BudgetOverview({ expenses, categories }: BudgetOverviewProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const spentById = new Map(expenses.map((item) => [item.categoryId, item.amount]))

  const budgets = categories
    .filter((category) => category.type === 'EXPENSE' && category.monthlyBudget !== null)
    .map((category) => {
      const limit = category.monthlyBudget!
      const spent = spentById.get(category.id) ?? 0
      return { category, limit, spent, ...budgetStatus(spent, limit) }
    })
    // As que mais gastaram do limite primeiro
    .sort((a, b) => b.share - a.share)

  const overCount = budgets.filter((budget) => budget.status === 'over').length

  const dialog = (
    <BudgetLimitsDialog
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      categories={categories}
      spentById={spentById}
      onSaved={() => router.invalidate()}
    />
  )

  if (budgets.length === 0) {
    return (
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1">
            <CardTitle>Orçamento do mês</CardTitle>
            <CardDescription>Defina um limite por mês nas categorias de despesa para acompanhar aqui.</CardDescription>
          </div>
          <Button variant="outline" onClick={() => setDialogOpen(true)}>
            Definir limites
          </Button>
        </CardHeader>
        {dialog}
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>Orçamento do mês</CardTitle>
          <CardDescription>
            {overCount === 0
              ? 'Todas as categorias estão dentro do limite.'
              : overCount === 1
                ? '1 categoria passou do limite.'
                : `${overCount} categorias passaram do limite.`}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
          <Pencil />
          Editar limites
        </Button>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {budgets.map(({ category, limit, spent }) => (
            <li key={category.id} className="grid gap-1.5">
              <span className="flex items-center justify-between gap-3 text-sm">
                <CategoryLabel category={category} />
                <span className="text-muted-foreground tabular-nums">
                  <span className="font-medium text-foreground">{formatMoney(spent)}</span> de {formatMoney(limit)}
                </span>
              </span>
              <BudgetBar spent={spent} limit={limit} label={category.name} />
              <BudgetStatusText spent={spent} limit={limit} />
            </li>
          ))}
        </ul>
      </CardContent>
      {dialog}
    </Card>
  )
}
