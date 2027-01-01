import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Dashboard } from '@/features/finance/types'
import { formatMoney, formatMoneyCompact } from '@/features/finance/utils/money'
import { formatMonth, formatMonthShort } from '@/features/finance/utils/month'
import { cn } from '@/lib/utils'

/** Topo "redondo" para o eixo: 3.870,00 → 4.000,00 (e a metade também fica redonda). */
function niceCeil(value: number) {
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 4, 6, 8, 10].find((candidate) => candidate * power >= value) ?? 10
  return step * power
}

const SERIES = [
  { key: 'income', label: 'Receitas', className: 'bg-chart-income' },
  { key: 'expense', label: 'Despesas', className: 'bg-chart-expense' },
] as const

interface MonthlyHistoryChartProps {
  /** Mês escolhido no painel (fica destacado). */
  month: string
  history: Dashboard['history']
}

/** Colunas de receitas e despesas dos últimos meses. Passe o mouse (ou o foco) num mês para ver os valores. */
export function MonthlyHistoryChart({ month, history }: MonthlyHistoryChartProps) {
  const largest = Math.max(...history.flatMap((item) => [item.income, item.expense]))
  const top = largest > 0 ? niceCeil(largest) : 0
  const height = (value: number) => `${(value / top) * 100}%`

  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimos 6 meses</CardTitle>
        <CardDescription>Receitas e despesas de cada mês.</CardDescription>
      </CardHeader>
      <CardContent>
        {top === 0 ? (
          <p className="py-8 text-center text-muted-foreground">Ainda não há lançamentos nesses meses.</p>
        ) : (
          <div className="grid gap-3">
            <ul className="flex gap-4 text-sm text-muted-foreground">
              {SERIES.map((series) => (
                <li key={series.key} className="flex items-center gap-2">
                  <span aria-hidden className={cn('size-2.5 rounded-[2px]', series.className)} />
                  {series.label}
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-[auto_1fr] gap-x-2" aria-hidden>
              {/* Eixo: topo, metade e zero */}
              <div className="relative h-48 w-14 text-right text-xs text-muted-foreground tabular-nums">
                {[top, top / 2, 0].map((tick, index) => (
                  <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${index * 50}%` }}>
                    {formatMoneyCompact(tick)}
                  </span>
                ))}
              </div>

              <div className="relative h-48">
                {[0, 50, 100].map((position) => (
                  <div key={position} className="absolute inset-x-0 border-t border-border" style={{ top: `${position}%` }} />
                ))}

                <div className="relative flex h-full">
                  {history.map((item, index) => (
                    <div key={item.month} className="group relative flex h-full flex-1 items-end justify-center gap-0.5 rounded-t-lg px-1 hover:bg-muted/60">
                      {SERIES.map((series) => (
                        <div
                          key={series.key}
                          className={cn('w-full max-w-6 rounded-t-[4px]', series.className, item[series.key] > 0 && 'min-h-0.5')}
                          style={{ height: height(item[series.key]) }}
                        />
                      ))}

                      {/* Valores do mês ao passar o mouse */}
                      <div
                        className={cn(
                          'pointer-events-none absolute top-1 z-10 hidden w-max rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md group-hover:block',
                          index === 0 ? 'left-0' : index === history.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                        )}
                      >
                        <p className="mb-1 font-medium first-letter:uppercase">{formatMonth(item.month)}</p>
                        {SERIES.map((series) => (
                          <p key={series.key} className="flex items-center gap-2">
                            <span className={cn('size-2 rounded-[2px]', series.className)} />
                            <span className="text-muted-foreground">{series.label}</span>
                            <span className="ml-auto pl-3 font-medium tabular-nums">{formatMoney(item[series.key])}</span>
                          </p>
                        ))}
                        <p className="mt-1 flex border-t pt-1">
                          <span className="text-muted-foreground">Saldo</span>
                          <span className="ml-auto pl-3 font-medium tabular-nums">{formatMoney(item.income - item.expense)}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div />
              <div className="flex pt-2 text-xs text-muted-foreground">
                {history.map((item) => (
                  <span
                    key={item.month}
                    className={cn('flex-1 text-center', item.month === month && 'font-medium text-foreground')}
                  >
                    {formatMonthShort(item.month)}
                  </span>
                ))}
              </div>
            </div>

            {/* Os mesmos números em tabela, para leitores de tela */}
            <table className="sr-only">
              <caption>Receitas e despesas dos últimos 6 meses</caption>
              <thead>
                <tr>
                  <th>Mês</th>
                  <th>Receitas</th>
                  <th>Despesas</th>
                  <th>Saldo</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.month}>
                    <td>{formatMonth(item.month)}</td>
                    <td>{formatMoney(item.income)}</td>
                    <td>{formatMoney(item.expense)}</td>
                    <td>{formatMoney(item.income - item.expense)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
