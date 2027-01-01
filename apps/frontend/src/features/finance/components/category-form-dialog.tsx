import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { createCategory } from '@/features/finance/api/create-category'
import { updateCategory } from '@/features/finance/api/update-category'
import { ColorPicker } from '@/features/finance/components/color-picker'
import { TypeToggle } from '@/features/finance/components/type-toggle'
import { type Category, type TransactionType, categoryColorSchema } from '@/features/finance/types'
import { parseMoney, toMoneyInput } from '@/features/finance/utils/money'
import { getApiErrorMessage } from '@/lib/api-client'

const MAX_BUDGET = 1_000_000_000 // R$ 10 milhões, em centavos

const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome à categoria.').max(60, 'Use no máximo 60 caracteres.'),
  type: z.enum(['EXPENSE', 'INCOME']),
  color: categoryColorSchema,
  /** Limite por mês, como digitado ("1.500,00"); vazio = sem limite. */
  budget: z.string().refine((value) => {
    if (!value.trim()) return true
    const cents = parseMoney(value)
    return cents !== null && cents > 0 && cents <= MAX_BUDGET
  }, 'Informe um valor maior que zero, como 1.500,00, ou deixe vazio.'),
})

type CategoryForm = z.infer<typeof categoryFormSchema>

interface CategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Categoria a editar; sem ela, cria uma nova. */
  category?: Category
  /** Tipo já marcado numa categoria nova. */
  defaultType?: TransactionType
  onSaved: () => Promise<void> | void
}

/** Modal para criar ou editar uma categoria: nome, tipo (só ao criar) e cor. */
export function CategoryFormDialog(props: CategoryFormDialogProps) {
  const { open, onOpenChange, category } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{category ? 'Editar categoria' : 'Nova categoria'}</DialogTitle>
          <DialogDescription>
            {category ? 'Mude o nome, a cor ou o limite do mês.' : 'Use categorias para ver para onde vai o seu dinheiro.'}
          </DialogDescription>
        </DialogHeader>
        <CategoryFormContent {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function CategoryFormContent({
  category,
  defaultType = 'EXPENSE',
  onSaved,
  onDone,
}: CategoryFormDialogProps & { onDone: () => void }) {
  const form = useForm<CategoryForm>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name ?? '',
      type: category?.type ?? defaultType,
      color: category?.color ?? 'indigo',
      budget: category?.monthlyBudget ? toMoneyInput(category.monthlyBudget) : '',
    },
  })
  const type = useWatch({ control: form.control, name: 'type' })

  const { isSubmitting } = form.formState

  async function onSubmit(data: CategoryForm) {
    try {
      // Limite só existe em despesas
      const monthlyBudget = data.type === 'EXPENSE' && data.budget.trim() ? parseMoney(data.budget) : null
      if (category) {
        await updateCategory(category.id, {
          name: data.name,
          color: data.color,
          ...(data.type === 'EXPENSE' && { monthlyBudget }),
        })
      } else {
        await createCategory({ name: data.name, type: data.type, color: data.color, monthlyBudget })
      }
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('name', { message: 'Você já tem uma categoria com esse nome.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved()
    toast.success(category ? 'Categoria atualizada.' : 'Categoria criada.')
    onDone()
  }

  const rootError = form.formState.errors.root?.message

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        {rootError && (
          <Alert variant="destructive">
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        )}

        {/* O tipo não muda depois de criada: os lançamentos dependem dele */}
        {!category && (
          <Controller
            name="type"
            control={form.control}
            render={({ field }) => <TypeToggle value={field.value} onChange={field.onChange} disabled={isSubmitting} />}
          />
        )}

        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="category-name">Nome</FieldLabel>
              <Input {...field} id="category-name" maxLength={60} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="color"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel id="category-color-label">Cor</FieldLabel>
              <ColorPicker value={field.value} onChange={field.onChange} labelledBy="category-color-label" />
            </Field>
          )}
        />

        {type === 'EXPENSE' && (
          <Controller
            name="budget"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="category-budget">Limite por mês</FieldLabel>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                    R$
                  </span>
                  <Input
                    {...field}
                    id="category-budget"
                    inputMode="decimal"
                    placeholder="Sem limite"
                    className="pl-9"
                    aria-invalid={fieldState.invalid}
                  />
                </div>
                <FieldDescription>Opcional. O painel mostra quanto já foi gasto desse limite.</FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isSubmitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}
