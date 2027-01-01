import { useRouter } from '@tanstack/react-router'
import { MoreHorizontal, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { AxiosError } from 'axios'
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
import { deleteCategory } from '@/features/finance/api/delete-category'
import { CategoryFormDialog } from '@/features/finance/components/category-form-dialog'
import { CategoryLabel } from '@/features/finance/components/category-label'
import type { Category, TransactionType } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { getApiErrorMessage } from '@/lib/api-client'

/** Categorias do usuário, separadas em despesas e receitas. */
export function CategoriesPage({ categories }: { categories: Category[] }) {
  const router = useRouter()
  const reload = () => router.invalidate()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Category | undefined>()
  const [newType, setNewType] = useState<TransactionType>('EXPENSE')
  const [deleting, setDeleting] = useState<Category | undefined>()
  const [pending, setPending] = useState(false)

  function openForm(options: { category?: Category; type?: TransactionType }) {
    setEditing(options.category)
    setNewType(options.type ?? 'EXPENSE')
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting) return
    setPending(true)
    try {
      await deleteCategory(deleting.id)
      await reload()
      toast.success(`Categoria “${deleting.name}” apagada.`)
    } catch (error) {
      toast.error(
        error instanceof AxiosError && error.response?.status === 409
          ? `“${deleting.name}” tem lançamentos ou recorrências. Mude a categoria deles ou apague-os antes.`
          : getApiErrorMessage(error),
      )
    } finally {
      setPending(false)
      setDeleting(undefined)
    }
  }

  const groups: { type: TransactionType; title: string; description: string }[] = [
    { type: 'EXPENSE', title: 'Despesas', description: 'Para onde o dinheiro vai.' },
    { type: 'INCOME', title: 'Receitas', description: 'De onde o dinheiro vem.' },
  ]

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Categorias</h1>
          <p className="text-muted-foreground">Organize os seus lançamentos do seu jeito.</p>
        </div>
        <Button onClick={() => openForm({})}>
          <Plus />
          Nova categoria
        </Button>
      </div>

      <div className="grid items-start gap-6 md:grid-cols-2">
        {groups.map((group) => {
          const items = categories.filter((category) => category.type === group.type)
          return (
            <Card key={group.type}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="grid gap-1.5">
                  <CardTitle>{group.title}</CardTitle>
                  <CardDescription>{group.description}</CardDescription>
                </div>
                <Button variant="ghost" size="icon" aria-label={`Nova categoria de ${group.title.toLowerCase()}`} onClick={() => openForm({ type: group.type })}>
                  <Plus />
                </Button>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">Nenhuma categoria.</p>
                ) : (
                  <ul className="divide-y">
                    {items.map((category) => (
                      <li key={category.id} className="flex items-center justify-between gap-3 py-2">
                        <span className="grid gap-0.5">
                          <CategoryLabel category={category} />
                          {category.monthlyBudget !== null && (
                            <span className="pl-[18px] text-xs text-muted-foreground tabular-nums">
                              Limite de {formatMoney(category.monthlyBudget)} por mês
                            </span>
                          )}
                        </span>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={`Ações para ${category.name}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => openForm({ category })}>Editar</DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(category)}>
                              Apagar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editing}
        defaultType={newType}
        onSaved={reload}
      />

      <AlertDialog open={deleting !== undefined} onOpenChange={(open) => !open && !pending && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar a categoria “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Só dá para apagar categorias sem lançamentos. Se você apagar todas, as categorias padrão voltam.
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
    </div>
  )
}
