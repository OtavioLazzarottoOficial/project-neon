import { useRouter } from '@tanstack/react-router'
import { MoreHorizontal, Plus } from 'lucide-react'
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
import { deleteRecurrence } from '@/features/finance/api/delete-recurrence'
import { CategoryLabel } from '@/features/finance/components/category-label'
import { RecurrenceFormDialog } from '@/features/finance/components/recurrence-form-dialog'
import { TransactionFormDialog } from '@/features/finance/components/transaction-form-dialog'
import type { Account, Category, Recurrence, TransactionType } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { getApiErrorMessage } from '@/lib/api-client'
import { cn } from '@/lib/utils'

/** "2027-01-10" → "10/01/2027" */
function formatDate(date: string) {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

interface RecurrencesPageProps {
  recurrences: Recurrence[]
  categories: Category[]
  accounts: Account[]
}

/** Lançamentos que se repetem todo mês: criar, editar os próximos meses e parar. */
export function RecurrencesPage({ recurrences, categories, accounts }: RecurrencesPageProps) {
  const router = useRouter()
  const reload = () => router.invalidate()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Recurrence | undefined>()
  const [stopping, setStopping] = useState<Recurrence | undefined>()
  const [pending, setPending] = useState(false)

  const categoriesById = new Map(categories.map((category) => [category.id, category]))

  async function confirmStop() {
    if (!stopping) return
    setPending(true)
    try {
      await deleteRecurrence(stopping.id)
      await reload()
      toast.success(`“${stopping.description}” não vai mais se repetir.`)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      setStopping(undefined)
    }
  }

  const groups: { type: TransactionType; title: string; description: string }[] = [
    { type: 'EXPENSE', title: 'Despesas', description: 'Contas e assinaturas que saem todo mês.' },
    { type: 'INCOME', title: 'Receitas', description: 'O que entra todo mês.' },
  ]

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Recorrentes</h1>
          <p className="text-muted-foreground">Lançamentos que entram sozinhos todo mês, no dia marcado.</p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus />
          Nova recorrência
        </Button>
      </div>

      {recurrences.length === 0 ? (
        <Card>
          <CardContent className="grid justify-items-center gap-3 py-10 text-center">
            <p className="text-muted-foreground">
              Nenhuma recorrência ainda. Cadastre aluguel, salário e assinaturas uma vez só.
            </p>
            <Button variant="outline" onClick={() => setFormOpen(true)}>
              <Plus />
              Criar a primeira
            </Button>
          </CardContent>
        </Card>
      ) : (
        groups.map((group) => {
          const items = recurrences.filter((recurrence) => recurrence.type === group.type)
          if (items.length === 0) return null
          const total = items.reduce((sum, item) => sum + item.amount, 0)

          return (
            <Card key={group.type}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
                <div className="grid gap-1">
                  <CardTitle>{group.title}</CardTitle>
                  <CardDescription>{group.description}</CardDescription>
                </div>
                <p className="text-sm text-muted-foreground">
                  Total por mês:{' '}
                  <span className={cn('font-medium tabular-nums', group.type === 'INCOME' ? 'text-positive' : 'text-foreground')}>
                    {formatMoney(total)}
                  </span>
                </p>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Dia</TableHead>
                      <TableHead>Próximo</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="w-12">
                        <span className="sr-only">Ações</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((recurrence) => (
                      <TableRow key={recurrence.id}>
                        <TableCell className="font-medium">{recurrence.description}</TableCell>
                        <TableCell>
                          <CategoryLabel category={categoriesById.get(recurrence.categoryId)} />
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">Todo dia {recurrence.day}</TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {formatDate(recurrence.nextDate)}
                        </TableCell>
                        <TableCell
                          className={cn(
                            'text-right font-medium tabular-nums',
                            recurrence.type === 'INCOME' && 'text-positive',
                          )}
                        >
                          {recurrence.type === 'INCOME' ? '+ ' : '− '}
                          {formatMoney(recurrence.amount)}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label={`Ações para ${recurrence.description}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setEditing(recurrence)}>Editar</DropdownMenuItem>
                              <DropdownMenuItem variant="destructive" onSelect={() => setStopping(recurrence)}>
                                Parar de repetir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )
        })
      )}

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categories={categories}
        accounts={accounts}
        defaultRepeat="monthly"
        onSaved={reload}
      />
      <RecurrenceFormDialog
        recurrence={editing}
        categories={categories}
        accounts={accounts}
        onClose={() => setEditing(undefined)}
        onSaved={reload}
      />

      <AlertDialog open={stopping !== undefined} onOpenChange={(open) => !open && !pending && setStopping(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Parar “{stopping?.description}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Não entra mais nenhum lançamento novo. Os que já foram lançados continuam na lista.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(event) => {
                // Mantém o diálogo aberto enquanto para
                event.preventDefault()
                void confirmStop()
              }}
            >
              {pending ? 'Parando...' : 'Parar de repetir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
