import { useRouter } from '@tanstack/react-router'
import { MoreHorizontal, Plus, Repeat, X } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { TransactionsSearch } from '@/features/finance/api/get-transactions'
import { AccountLabel } from '@/features/finance/components/account-label'
import { CategoryLabel } from '@/features/finance/components/category-label'
import { DeleteTransactionDialog } from '@/features/finance/components/delete-transaction-dialog'
import { MonthNavigator } from '@/components/month-navigator'
import { MonthSummaryCards } from '@/features/finance/components/month-summary-cards'
import { TransactionFormDialog } from '@/features/finance/components/transaction-form-dialog'
import type { Account, Category, MonthSummary, Transaction, TransactionType } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { formatDay, formatMonth } from '@/features/finance/utils/month'
import { cn } from '@/lib/utils'

/** Valor do seletor quando não há filtro (o Select do Radix não aceita ""). */
const ALL = 'all'

interface TransactionsPageProps {
  /** Mês mostrado, "2026-12". */
  month: string
  /** Filtros atuais (vêm da URL). */
  filters: Omit<TransactionsSearch, 'month'>
  categories: Category[]
  accounts: Account[]
  transactions: Transaction[]
  summary: MonthSummary
  /** Troca o mês ou os filtros; quem chama guarda na URL. */
  onSearchChange: (search: TransactionsSearch) => void
}

/** Lançamentos do mês: totais, filtros, tabela e os modais de criar, editar e apagar. */
export function TransactionsPage({
  month,
  filters,
  categories,
  accounts,
  transactions,
  summary,
  onSearchChange,
}: TransactionsPageProps) {
  const router = useRouter()
  const reload = () => router.invalidate()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | undefined>()
  const [deleting, setDeleting] = useState<Transaction | undefined>()

  const categoriesById = new Map(categories.map((category) => [category.id, category]))
  const filterCategories = categories.filter((category) => !filters.type || category.type === filters.type)
  const accountsById = new Map(accounts.map((account) => [account.id, account]))
  // Com uma conta só, a coluna e o filtro de conta não ajudam
  const showAccounts = accounts.length > 1 || filters.accountId !== undefined
  const hasFilters = Boolean(filters.type || filters.categoryId || filters.accountId)

  function openForm(transaction?: Transaction) {
    setEditing(transaction)
    setFormOpen(true)
  }

  function changeType(value: string) {
    const type = value === ALL ? undefined : (value as TransactionType)
    // A categoria escolhida é do outro tipo: tira o filtro dela
    const category = filters.categoryId ? categoriesById.get(filters.categoryId) : undefined
    const categoryId = category && type && category.type !== type ? undefined : filters.categoryId
    onSearchChange({ ...filters, month, type, categoryId })
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Lançamentos</h1>
          <p className="text-muted-foreground">Suas despesas e receitas, mês a mês.</p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus />
          Novo lançamento
        </Button>
      </div>

      <MonthSummaryCards summary={summary} />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <MonthNavigator month={month} onChange={(next) => onSearchChange({ ...filters, month: next })} />

          <div className="flex flex-wrap items-center gap-3">
            <Select value={filters.type ?? ALL} onValueChange={changeType}>
              <SelectTrigger className="w-40" aria-label="Filtrar por tipo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos os tipos</SelectItem>
                <SelectItem value="EXPENSE">Despesas</SelectItem>
                <SelectItem value="INCOME">Receitas</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.categoryId ?? ALL}
              onValueChange={(value) => onSearchChange({ ...filters, month, categoryId: value === ALL ? undefined : value })}
            >
              <SelectTrigger className="w-48" aria-label="Filtrar por categoria">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todas as categorias</SelectItem>
                {filterCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <CategoryLabel category={category} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {showAccounts && (
              <Select
                value={filters.accountId ?? ALL}
                onValueChange={(value) => onSearchChange({ ...filters, month, accountId: value === ALL ? undefined : value })}
              >
                <SelectTrigger className="w-44" aria-label="Filtrar por conta">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Todas as contas</SelectItem>
                  {accounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      <AccountLabel account={account} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={() => onSearchChange({ month })}>
                <X />
                Limpar filtros
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {transactions.length === 0 ? (
            <div className="grid justify-items-center gap-3 py-10 text-center">
              <p className="text-muted-foreground">
                {hasFilters
                  ? 'Nenhum lançamento com esses filtros neste mês.'
                  : `Nenhum lançamento em ${formatMonth(month)}.`}
              </p>
              {!hasFilters && (
                <Button variant="outline" onClick={() => openForm()}>
                  <Plus />
                  Registrar o primeiro
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Categoria</TableHead>
                  {showAccounts && <TableHead>Conta</TableHead>}
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="text-muted-foreground tabular-nums">{formatDay(transaction.date)}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        <span className="font-medium">{transaction.description}</span>
                        {transaction.installment && (
                          <Badge variant="secondary" className="tabular-nums">
                            {transaction.installment.number}/{transaction.installment.total}
                          </Badge>
                        )}
                        {transaction.recurrenceId && (
                          <Badge variant="secondary" title="Recorrente: entra todo mês">
                            <Repeat aria-hidden />
                            <span className="sr-only">Recorrente</span>
                          </Badge>
                        )}
                      </span>
                    </TableCell>
                    <TableCell>
                      <CategoryLabel category={categoriesById.get(transaction.categoryId)} />
                    </TableCell>
                    {showAccounts && (
                      <TableCell>
                        <AccountLabel account={accountsById.get(transaction.accountId)} />
                      </TableCell>
                    )}
                    <TableCell
                      className={cn(
                        'text-right font-medium tabular-nums',
                        transaction.type === 'INCOME' && 'text-positive',
                      )}
                    >
                      {transaction.type === 'INCOME' ? '+ ' : '− '}
                      {formatMoney(transaction.amount)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Ações para ${transaction.description}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openForm(transaction)}>Editar</DropdownMenuItem>
                          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(transaction)}>
                            Apagar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categories={categories}
        accounts={accounts}
        transaction={editing}
        defaultType={filters.type}
        defaultAccountId={filters.accountId}
        onSaved={reload}
      />
      <DeleteTransactionDialog transaction={deleting} onClose={() => setDeleting(undefined)} onDeleted={reload} />
    </div>
  )
}

