import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { BudgetBar, BudgetStatusText } from '@/features/finance/components/budget-status'
import { CategoryLabel } from '@/features/finance/components/category-label'
import { TransactionFormDialog } from '@/features/finance/components/transaction-form-dialog'
import type { Account, Category, Dashboard, Transaction } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { effectiveSpendingLimit } from '@/features/finance/utils/spending-limit'
import { cn } from '@/lib/utils'

interface TodayFinanceCardProps {
  /** Hoje ("2026-12-29"), no fuso de quem usa. */
  today: string
  /** Painel do mês atual. */
  dashboard: Dashboard
  /** Lançamentos do mês atual. */
  transactions: Transaction[]
  accounts: Account[]
  categories: Category[]
  onSaved: () => Promise<void> | void
}

const MAX_LISTED = 4

/** Resumo de finanças na tela Hoje: gasto do dia, gasto do mês frente ao limite e saldo das contas. */
export function TodayFinanceCard({ today, dashboard, transactions, accounts, categories, onSaved }: TodayFinanceCardProps) {
  const [formOpen, setFormOpen] = useState(false)

  const todays = transactions.filter((transaction) => transaction.date === today)
  const spentToday = todays.filter((item) => item.type === 'EXPENSE').reduce((sum, item) => sum + item.amount, 0)
  const spentMonth = dashboard.summary.expense
  const limit = effectiveSpendingLimit(dashboard.spendingLimit)
  const balance = accounts.reduce((sum, account) => sum + account.balance, 0)
  const categoriesById = new Map(categories.map((category) => [category.id, category]))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Finanças</CardTitle>
        <CardDescription>O que saiu hoje e como está o mês.</CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" onClick={() => setFormOpen(true)}>
            <Plus />
            Lançamento
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-1">
            <p className="text-sm text-muted-foreground">Gasto hoje</p>
            <p className="text-2xl font-semibold tabular-nums">{formatMoney(spentToday)}</p>
          </div>
          <div className="grid gap-1">
            <p className="text-sm text-muted-foreground">Saldo nas contas</p>
            <p className={cn('text-2xl font-semibold tabular-nums', balance < 0 && 'text-destructive')}>
              {formatMoney(balance)}
            </p>
          </div>
        </div>

        <div className="grid gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
            <span className="text-muted-foreground">Gasto no mês</span>
            <span>
              <span className="font-medium tabular-nums">{formatMoney(spentMonth)}</span>
              {limit !== null && <span className="text-muted-foreground tabular-nums"> de {formatMoney(limit)}</span>}
            </span>
          </div>
          {limit !== null ? (
            <>
              <BudgetBar spent={spentMonth} limit={limit} label="Gasto do mês frente ao limite" />
              <BudgetStatusText spent={spentMonth} limit={limit} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Sem limite de gastos.{' '}
              <Link to="/finance" className="font-medium text-primary underline-offset-4 hover:underline">
                Definir no painel
              </Link>
            </p>
          )}
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-medium">Lançado hoje</p>
          {todays.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nada lançado hoje.</p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {todays.slice(0, MAX_LISTED).map((transaction) => (
                <li key={transaction.id} className="flex items-center justify-between gap-3">
                  <div className="grid min-w-0 gap-0.5">
                    <span className="truncate font-medium">{transaction.description}</span>
                    <span className="text-xs">
                      <CategoryLabel category={categoriesById.get(transaction.categoryId)} />
                    </span>
                  </div>
                  <span
                    className={cn('shrink-0 font-medium tabular-nums', transaction.type === 'INCOME' && 'text-positive')}
                  >
                    {transaction.type === 'INCOME' ? '+ ' : '− '}
                    {formatMoney(transaction.amount)}
                  </span>
                </li>
              ))}
              {todays.length > MAX_LISTED && (
                <li className="text-muted-foreground">e mais {todays.length - MAX_LISTED}</li>
              )}
            </ul>
          )}
        </div>
      </CardContent>

      <CardFooter>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/finance">
            Abrir finanças
            <ArrowUpRight />
          </Link>
        </Button>
      </CardFooter>

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categories={categories}
        accounts={accounts}
        onSaved={onSaved}
      />
    </Card>
  )
}
