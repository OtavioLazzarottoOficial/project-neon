import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { Controller, useForm } from 'react-hook-form'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { updateRecurrence } from '@/features/finance/api/update-recurrence'
import { AccountSelectField } from '@/features/finance/components/account-label'
import { CategoryLabel } from '@/features/finance/components/category-label'
import type { Account, Category, Recurrence } from '@/features/finance/types'
import { parseMoney, toMoneyInput } from '@/features/finance/utils/money'
import { getApiErrorMessage } from '@/lib/api-client'

const MAX_AMOUNT = 1_000_000_000 // R$ 10 milhões, em centavos

const recurrenceFormSchema = z.object({
  description: z.string().trim().min(1, 'Descreva o lançamento.').max(200, 'Use no máximo 200 caracteres.'),
  amount: z.string().refine((value) => {
    const cents = parseMoney(value)
    return cents !== null && cents > 0 && cents <= MAX_AMOUNT
  }, 'Informe um valor maior que zero, como 450,90.'),
  categoryId: z.string().min(1, 'Escolha uma categoria.'),
  accountId: z.string().min(1, 'Escolha uma conta.'),
  day: z.coerce.number<string>().int('Use um número inteiro.').min(1, 'De 1 a 31.').max(31, 'De 1 a 31.'),
})

type RecurrenceFormInput = z.input<typeof recurrenceFormSchema>
type RecurrenceFormOutput = z.output<typeof recurrenceFormSchema>

interface RecurrenceFormDialogProps {
  /** Recorrência a editar; sem ela o modal fica fechado. */
  recurrence: Recurrence | undefined
  categories: Category[]
  accounts: Account[]
  onClose: () => void
  onSaved: () => Promise<void> | void
}

/** Modal para mudar os próximos lançamentos de uma recorrência. Os já lançados não mudam. */
export function RecurrenceFormDialog({ recurrence, categories, accounts, onClose, onSaved }: RecurrenceFormDialogProps) {
  return (
    <Dialog open={recurrence !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar recorrência</DialogTitle>
          <DialogDescription>Vale para os próximos meses. O que já foi lançado não muda.</DialogDescription>
        </DialogHeader>
        {recurrence && (
          <RecurrenceForm
            recurrence={recurrence}
            categories={categories}
            accounts={accounts}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function RecurrenceForm({
  recurrence,
  categories,
  accounts,
  onClose,
  onSaved,
}: RecurrenceFormDialogProps & { recurrence: Recurrence }) {
  const form = useForm<RecurrenceFormInput, unknown, RecurrenceFormOutput>({
    resolver: zodResolver(recurrenceFormSchema),
    defaultValues: {
      description: recurrence.description,
      amount: toMoneyInput(recurrence.amount),
      categoryId: recurrence.categoryId,
      accountId: recurrence.accountId,
      day: String(recurrence.day),
    },
  })

  // O tipo não muda: só categorias do mesmo tipo
  const typeCategories = categories.filter((category) => category.type === recurrence.type)
  const { isSubmitting } = form.formState

  async function onSubmit(data: RecurrenceFormOutput) {
    try {
      await updateRecurrence(recurrence.id, {
        categoryId: data.categoryId,
        accountId: data.accountId,
        description: data.description,
        amount: parseMoney(data.amount)!,
        day: data.day,
      })
    } catch (error) {
      const body = (error instanceof AxiosError ? error.response?.data : undefined) as
        | { errors?: Record<string, string[]> }
        | undefined
      if (body?.errors?.accountId) {
        form.setError('accountId', { message: 'Escolha uma conta válida.' })
      } else if (body?.errors?.categoryId) {
        form.setError('categoryId', { message: 'Escolha uma categoria válida.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved()
    toast.success('Recorrência atualizada.')
    onClose()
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

        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="recurrence-description">Descrição</FieldLabel>
              <Input {...field} id="recurrence-description" maxLength={200} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <Controller
            name="amount"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="recurrence-amount">Valor por mês</FieldLabel>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                    R$
                  </span>
                  <Input
                    {...field}
                    id="recurrence-amount"
                    inputMode="decimal"
                    placeholder="0,00"
                    className="pl-9"
                    aria-invalid={fieldState.invalid}
                  />
                </div>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            name="day"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="recurrence-day">Dia do mês</FieldLabel>
                <Input
                  {...field}
                  value={String(field.value ?? '')}
                  id="recurrence-day"
                  type="number"
                  min={1}
                  max={31}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>
        <FieldDescription className="-mt-3">Em mês mais curto, cai no último dia.</FieldDescription>

        <Controller
          name="categoryId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="recurrence-category">Categoria</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="recurrence-category" className="w-full" aria-invalid={fieldState.invalid}>
                  <SelectValue placeholder="Escolha uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  {typeCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      <CategoryLabel category={category} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <AccountSelectField
          control={form.control}
          name="accountId"
          id="recurrence-account"
          label={recurrence.type === 'EXPENSE' ? 'Sai de' : 'Entra em'}
          accounts={accounts}
        />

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
