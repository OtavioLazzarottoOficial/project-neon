import { Link } from '@tanstack/react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CategoryLabel } from '@/features/finance/components/category-label'
import type { Category, Dashboard } from '@/features/finance/types'
import { categoryColorClasses } from '@/features/finance/utils/category-colors'
import { formatMoney } from '@/features/finance/utils/money'
import { formatMonth } from '@/features/finance/utils/month'
import { cn } from '@/lib/utils'

/** Acima disso, as menores categorias viram uma linha "Outras". */
const MAX_ROWS = 6

interface ExpensesByCategoryProps {
  month: string
  expenses: Dashboard['expensesByCategory']
  categories: Category[]
}

interface Row {
  key: string
  category?: Category
  label?: string
  amount: number
}

/** Barras horizontais com as despesas do mês por categoria, da maior para a menor. */
export function ExpensesByCategory({ month, expenses, categories }: ExpensesByCategoryProps) {
  const categoriesById = new Map(categories.map((category) => [category.id, category]))
  const total = expenses.reduce((sum, item) => sum + item.amount, 0)

  const rows: Row[] = expenses.map((item) => ({
    key: item.categoryId,
    category: categoriesById.get(item.categoryId),
    amount: item.amount,
  }))
  if (rows.length > MAX_ROWS) {
    const rest = rows.splice(MAX_ROWS - 1)
    rows.push({ key: 'others', label: `Outras (${rest.length})`, amount: rest.reduce((sum, row) => sum + row.amount, 0) })
  }

  const largest = rows[0]?.amount ?? 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gastos por categoria</CardTitle>
        <CardDescription>Para onde foi o dinheiro no mês.</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">Nenhuma despesa em {formatMonth(month)}.</p>
        ) : (
          <ul className="grid gap-1">
            {rows.map((row) => {
              const share = Math.round((row.amount / total) * 100)
              const content = (
                <>
                  <span className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2">
                      {row.label ? (
                        <span className="text-muted-foreground">{row.label}</span>
                      ) : (
                        <CategoryLabel category={row.category} />
                      )}
                      <span className="text-xs text-muted-foreground tabular-nums">{share}%</span>
                    </span>
                    <span className="font-medium tabular-nums">{formatMoney(row.amount)}</span>
                  </span>
                  <span className="mt-1.5 block h-2">
                    <span
                      className={cn(
                        'block h-full min-w-0.5 rounded-r-[4px]',
                        row.category ? categoryColorClasses[row.category.color] : 'bg-muted-foreground/50',
                      )}
                      style={{ width: `${(row.amount / largest) * 100}%` }}
                    />
                  </span>
                </>
              )

              return (
                <li key={row.key}>
                  {row.category ? (
                    // Abre os lançamentos do mês já filtrados pela categoria
                    <Link
                      to="/finance/transactions"
                      search={{ month, type: 'EXPENSE', categoryId: row.category.id }}
                      className="block rounded-lg px-2 py-2 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="px-2 py-2">
                      {content}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
