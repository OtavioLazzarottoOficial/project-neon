import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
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
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { deleteFood } from '@/features/nutrition/api/delete-food'
import { FoodBrowser } from '@/features/nutrition/components/food-browser'
import { FoodFormDialog } from '@/features/nutrition/components/food-form-dialog'
import type { Food } from '@/features/nutrition/types'
import { getApiErrorMessage } from '@/lib/api-client'

interface FoodsPageProps {
  foods: Food[]
  onChanged: () => Promise<void> | void
}

/** Lista de alimentos: buscar, criar, editar e apagar. */
export function FoodsPage({ foods, onChanged }: FoodsPageProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Food | undefined>()
  const [deleting, setDeleting] = useState<Food | undefined>()
  const [pending, setPending] = useState(false)

  const openForm = (food?: Food) => {
    setEditing(food)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting) return
    setPending(true)
    try {
      await deleteFood(deleting.id)
      await onChanged()
      toast.success('Alimento apagado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      setDeleting(undefined)
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Alimentos</h1>
          <p className="text-muted-foreground">
            {foods.length} alimentos. Os da lista inicial vêm da Tabela TACO (UNICAMP); os valores são de 100 g.
          </p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus />
          Novo alimento
        </Button>
      </div>

      <Card>
        <CardContent>
          <FoodBrowser
            foods={foods}
            onSelect={openForm}
            renderAction={(food) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" className="mr-1" aria-label={`Opções de ${food.name}`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => openForm(food)}>
                    <Pencil />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(food)}>
                    <Trash2 />
                    Apagar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          />
        </CardContent>
      </Card>

      <FoodFormDialog open={formOpen} onOpenChange={setFormOpen} food={editing} onSaved={() => onChanged()} />

      <AlertDialog open={deleting !== undefined} onOpenChange={(open) => !open && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Ele sai da sua lista. O que você já registrou nas refeições continua lá.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={pending} onClick={() => void confirmDelete()}>
              {pending ? 'Apagando...' : 'Apagar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
