import { Link, useRouter } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { ArrowLeftRight, ArrowRight, MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { deleteAccount } from '@/features/finance/api/delete-account'
import { deleteTransfer } from '@/features/finance/api/delete-transfer'
import { AccountFormDialog } from '@/features/finance/components/account-form-dialog'
import { AccountLabel } from '@/features/finance/components/account-label'
import { BalanceCard } from '@/features/finance/components/balance-card'
import { MonthNavigator } from '@/components/month-navigator'
import { TransferFormDialog } from '@/features/finance/components/transfer-form-dialog'
import type { Account, Transfer } from '@/features/finance/types'
import { accountTypeLabels } from '@/features/finance/utils/labels'
import { formatMoney } from '@/features/finance/utils/money'
import { formatDay, formatMonth } from '@/features/finance/utils/month'
import { getApiErrorMessage } from '@/lib/api-client'
import { cn } from '@/lib/utils'

interface AccountsPageProps {
  /** Mês das transferências mostradas, "2026-12". */
  month: string
  accounts: Account[]
  transfers: Transfer[]
  /** Troca o mês das transferências; quem chama guarda na URL. */
  onMonthChange: (month: string) => void
}

/** Contas e carteiras com o saldo de hoje, e as transferências entre elas no mês. */
export function AccountsPage({ month, accounts, transfers, onMonthChange }: AccountsPageProps) {
  const router = useRouter()
  const reload = () => router.invalidate()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Account | undefined>()
  const [transferOpen, setTransferOpen] = useState(false)
  const [deleting, setDeleting] = useState<Account | undefined>()
  const [undoing, setUndoing] = useState<Transfer | undefined>()
  const [pending, setPending] = useState(false)

  const accountsById = new Map(accounts.map((account) => [account.id, account]))
  const cards = accounts.filter((account) => account.type === 'CREDIT_CARD')
  const available = accounts.filter((account) => account.type !== 'CREDIT_CARD').reduce((sum, a) => sum + a.balance, 0)
  const cardsBalance = cards.reduce((sum, account) => sum + account.balance, 0)
  const canTransfer = accounts.length >= 2

  function openForm(account?: Account) {
    setEditing(account)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting) return
    setPending(true)
    try {
      await deleteAccount(deleting.id)
      await reload()
      toast.success(`Conta “${deleting.name}” apagada.`)
    } catch (error) {
      toast.error(
        error instanceof AxiosError && error.response?.status === 409
          ? `“${deleting.name}” tem lançamentos, recorrências ou transferências. Mude-os de conta ou apague-os antes.`
          : getApiErrorMessage(error),
      )
    } finally {
      setPending(false)
      setDeleting(undefined)
    }
  }

  async function confirmUndo() {
    if (!undoing) return
    setPending(true)
    try {
      await deleteTransfer(undoing.id)
      await reload()
      toast.success('Transferência desfeita.')
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      setUndoing(undefined)
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Contas</h1>
          <p className="text-muted-foreground">Onde o seu dinheiro está, com o saldo de hoje.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canTransfer && (
            <Button variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowLeftRight />
              Transferir
            </Button>
          )}
          <Button onClick={() => openForm()}>
            <Plus />
            Nova conta
          </Button>
        </div>
      </div>

      <div className={cn('grid gap-4', cards.length > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-1')}>
        {cards.length > 0 && (
          <>
            <TotalCard label="Disponível nas contas" value={available} />
            {/* Quanto se deve nos cartões, sem sinal, como em cada cartão */}
            <TotalCard label="Faturas dos cartões" value={-cardsBalance || 0} plain />
          </>
        )}
        <TotalCard label="Saldo total" value={available + cardsBalance} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {accounts.map((account) => (
          <AccountCard
            key={account.id}
            account={account}
            onEdit={() => openForm(account)}
            onDelete={() => setDeleting(account)}
          />
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1.5">
            <CardTitle>Transferências</CardTitle>
            <CardDescription>Dinheiro que mudou de conta: não entra nas despesas nem nas receitas.</CardDescription>
          </div>
          <MonthNavigator month={month} onChange={onMonthChange} />
        </CardHeader>
        <CardContent>
          {transfers.length === 0 ? (
            <div className="grid justify-items-center gap-3 py-8 text-center">
              <p className="text-muted-foreground">
                {canTransfer
                  ? `Nenhuma transferência em ${formatMonth(month)}.`
                  : 'Crie outra conta para mover dinheiro entre elas (ex.: sacar do banco para a carteira).'}
              </p>
              {canTransfer && (
                <Button variant="outline" onClick={() => setTransferOpen(true)}>
                  <ArrowLeftRight />
                  Transferir
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Data</TableHead>
                  <TableHead>De → Para</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className="text-muted-foreground tabular-nums">{formatDay(transfer.date)}</TableCell>
                    <TableCell>
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <AccountLabel account={accountsById.get(transfer.fromAccountId)} />
                        <ArrowRight className="size-3.5 text-muted-foreground" aria-label="para" />
                        <AccountLabel account={accountsById.get(transfer.toAccountId)} />
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{transfer.description || '—'}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatMoney(transfer.amount)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Desfazer a transferência de ${formatMoney(transfer.amount)} do dia ${formatDay(transfer.date)}`}
                        onClick={() => setUndoing(transfer)}
                      >
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AccountFormDialog open={formOpen} onOpenChange={setFormOpen} account={editing} onSaved={reload} />
      <TransferFormDialog open={transferOpen} onOpenChange={setTransferOpen} accounts={accounts} onSaved={reload} />

      <AlertDialog open={deleting !== undefined} onOpenChange={(open) => !open && !pending && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar a conta “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Só dá para apagar contas sem lançamentos, recorrências ou transferências.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(event) => {
                event.preventDefault()
                void confirmDelete()
              }}
            >
              {pending ? 'Apagando...' : 'Sim, apagar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={undoing !== undefined} onOpenChange={(open) => !open && !pending && setUndoing(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desfazer esta transferência?</AlertDialogTitle>
            <AlertDialogDescription>
              {undoing &&
                `${formatMoney(undoing.amount)} voltam de “${accountsById.get(undoing.toAccountId)?.name}” para “${accountsById.get(undoing.fromAccountId)?.name}”.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(event) => {
                event.preventDefault()
                void confirmUndo()
              }}
            >
              {pending ? 'Desfazendo...' : 'Sim, desfazer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function TotalCard({ label, value, plain = false }: { label: string; value: number; plain?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className={cn('text-xl tabular-nums', !plain && value < 0 && 'text-destructive')}>{formatMoney(value)}</CardTitle>
      </CardHeader>
    </Card>
  )
}

interface AccountCardProps {
  account: Account
  onEdit: () => void
  onDelete: () => void
}

function AccountCard({ account, onEdit, onDelete }: AccountCardProps) {
  const isCard = account.type === 'CREDIT_CARD'
  // No cartão, saldo negativo é a fatura: mostra quanto deve, sem sinal
  const owing = isCard && account.balance < 0

  return (
    <BalanceCard
      color={account.color}
      title={<span className="block truncate">{account.name}</span>}
      label={owing ? 'Fatura em aberto' : 'Saldo'}
      value={owing ? -account.balance : account.balance}
      highlightNegative={!isCard}
      footer={accountTypeLabels[account.type]}
      action={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="-mt-1.5 -mr-2 text-zinc-950 hover:bg-zinc-950/10 hover:text-zinc-950"
              aria-label={`Ações para ${account.name}`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link to="/finance/transactions" search={{ accountId: account.id }}>
                Ver lançamentos
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onEdit}>Editar</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              Apagar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      }
    />
  )
}
