import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { Info } from 'lucide-react'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createRecurrence } from '@/features/finance/api/create-recurrence'
import { createTransaction } from '@/features/finance/api/create-transaction'
import { updateTransaction } from '@/features/finance/api/update-transaction'
import { AccountSelectField } from '@/features/finance/components/account-label'
import { CategoryLabel } from '@/features/finance/components/category-label'
import { TypeToggle } from '@/features/finance/components/type-toggle'
import type { Account, Category, Transaction, TransactionType } from '@/features/finance/types'
import { formatMoney, parseMoney, toMoneyInput } from '@/features/finance/utils/money'
import { today } from '@/features/finance/utils/month'
import { warnAboutSpendingLimit } from '@/features/finance/utils/spending-limit'
import { getApiErrorMessage } from '@/lib/api-client'

const MAX_AMOUNT = 1_000_000_000 // R$ 10 milhões, em centavos

const transactionFormSchema = z
  .object({
    type: z.enum(['EXPENSE', 'INCOME']),
    description: z.string().trim().min(1, 'Descreva o lançamento.').max(200, 'Use no máximo 200 caracteres.'),
    amount: z.string().refine((value) => {
      const cents = parseMoney(value)
      return cents !== null && cents > 0 && cents <= MAX_AMOUNT
    }, 'Informe um valor maior que zero, como 450,90.'),
    date: z.iso.date('Informe a data.'),
    categoryId: z.string().min(1, 'Escolha uma categoria.'),
    accountId: z.string().min(1, 'Escolha uma conta.'),
    /** Só ao criar: uma vez, parcelado (só despesa) ou todo mês. */
    repeat: z.enum(['once', 'installments', 'monthly']),
    installments: z.coerce
      .number<string>()
      .int('Use um número inteiro.')
      .min(2, 'Pelo menos 2.')
      .max(60, 'No máximo 60 parcelas.')
      .catch(2),
  })
  // Só confere quando o valor é válido (senão o erro já aparece no campo do valor)
  .refine(
    (data) => data.repeat !== 'installments' || (parseMoney(data.amount) ?? Infinity) >= data.installments,
    { message: 'O valor é pequeno demais para tantas parcelas.', path: ['installments'] },
  )

type TransactionFormInput = z.input<typeof transactionFormSchema>
type TransactionFormOutput = z.output<typeof transactionFormSchema>

export type TransactionRepeat = TransactionFormOutput['repeat']

const repeatLabels: Record<TransactionRepeat, string> = {
  once: 'Não repete',
  installments: 'Parcelado',
  monthly: 'Todo mês',
}

interface TransactionFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: Category[]
  accounts: Account[]
  /** Lançamento a editar; sem ele, cria um novo. */
  transaction?: Transaction
  /** Tipo já marcado num lançamento novo. */
  defaultType?: TransactionType
  /** Conta já escolhida num lançamento novo (ex.: o filtro de conta da lista); sem ela, a primeira. */
  defaultAccountId?: string
  /** Repetição já marcada num lançamento novo (ex.: "monthly" na página de recorrentes). */
  defaultRepeat?: TransactionRepeat
  onSaved: () => Promise<void> | void
}

/** Modal para registrar ou editar uma despesa ou receita. */
export function TransactionFormDialog(props: TransactionFormDialogProps) {
  const { open, onOpenChange, transaction, defaultRepeat } = props
  const title = transaction ? 'Editar lançamento' : defaultRepeat === 'monthly' ? 'Nova recorrência' : 'Novo lançamento'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {transaction ? 'Altere os dados e salve.' : 'Registre uma despesa ou uma receita.'}
          </DialogDescription>
        </DialogHeader>
        {/* Montado só com o modal aberto: cada abertura começa do zero (ou dos dados do lançamento) */}
        <TransactionForm {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function TransactionForm({
  categories,
  accounts,
  defaultAccountId,
  transaction,
  defaultType = 'EXPENSE',
  defaultRepeat = 'once',
  onSaved,
  onDone,
}: TransactionFormDialogProps & { onDone: () => void }) {
  const isEditing = transaction !== undefined

  const form = useForm<TransactionFormInput, unknown, TransactionFormOutput>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: transaction?.type ?? defaultType,
      description: transaction?.description ?? '',
      amount: transaction ? toMoneyInput(transaction.amount) : '',
      date: transaction?.date ?? today(),
      categoryId: transaction?.categoryId ?? '',
      accountId: transaction?.accountId ?? defaultAccountId ?? accounts[0]?.id ?? '',
      repeat: defaultRepeat,
      installments: '2',
    },
  })

  const [type, repeat, installmentsInput, amountInput, dateInput] = useWatch({
    control: form.control,
    name: ['type', 'repeat', 'installments', 'amount', 'date'],
  })
  const typeCategories = categories.filter((category) => category.type === type)
  const installments = repeat === 'installments' ? Number(installmentsInput) || 1 : 1
  const amount = parseMoney(amountInput)
  const { isSubmitting } = form.formState

  function changeType(next: TransactionType) {
    form.setValue('type', next)
    // A categoria escolhida era do outro tipo: limpa
    const current = categories.find((category) => category.id === form.getValues('categoryId'))
    if (current && current.type !== next) form.setValue('categoryId', '')
    // Receita não é parcelada
    if (next === 'INCOME' && form.getValues('repeat') === 'installments') form.setValue('repeat', 'once')
  }

  async function onSubmit(data: TransactionFormOutput) {
    const payload = {
      type: data.type,
      categoryId: data.categoryId,
      accountId: data.accountId,
      description: data.description,
      amount: parseMoney(data.amount)!,
      date: data.date,
    }

    try {
      if (transaction) {
        await updateTransaction(transaction.id, payload)
      } else if (data.repeat === 'monthly') {
        const { date, ...rest } = payload
        await createRecurrence({ ...rest, startDate: date })
      } else {
        await createTransaction({ ...payload, installments: data.repeat === 'installments' ? data.installments : 1 })
      }
    } catch (error) {
      const errors = (error instanceof AxiosError ? error.response?.data : undefined) as
        | { errors?: Record<string, string[]> }
        | undefined

      if (errors?.errors?.accountId) {
        form.setError('accountId', { message: 'Escolha uma conta válida.' })
      } else if (errors?.errors?.categoryId) {
        form.setError('categoryId', { message: 'Escolha uma categoria válida.' })
      } else if (errors?.errors?.startDate) {
        form.setError('date', { message: 'Uma recorrência pode começar no máximo 12 meses atrás.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved()
    toast.success(
      isEditing
        ? 'Lançamento atualizado.'
        : data.repeat === 'installments'
          ? `Compra registrada em ${data.installments} parcelas.`
          : data.repeat === 'monthly'
            ? `Recorrência criada: todo dia ${Number(data.date.slice(8))}.`
            : 'Lançamento registrado.',
    )
    onDone()
    // Despesa (ou compra parcelada, pelo mês da 1ª parcela) perto ou acima do limite do mês: avisa
    if (data.type === 'EXPENSE') void warnAboutSpendingLimit(data.date.slice(0, 7))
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

        {transaction?.installment && (
          <Alert>
            <Info />
            <AlertDescription>
              Parcela {transaction.installment.number} de {transaction.installment.total}: as outras parcelas não mudam.
            </AlertDescription>
          </Alert>
        )}

        {transaction?.recurrenceId && (
          <Alert>
            <Info />
            <AlertDescription>
              <span>
                Lançamento recorrente: mudar aqui altera só este mês. Para os próximos, edite em{' '}
                <Link to="/finance/recurrences" className="font-medium text-foreground underline underline-offset-4">
                  Recorrentes
                </Link>
                .
              </span>
            </AlertDescription>
          </Alert>
        )}

        <TypeToggle value={type} onChange={changeType} disabled={isSubmitting} />

        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="transaction-description">Descrição</FieldLabel>
              <Input
                {...field}
                id="transaction-description"
                placeholder={type === 'EXPENSE' ? 'Ex.: Mercado do mês' : 'Ex.: Salário'}
                maxLength={200}
                aria-invalid={fieldState.invalid}
              />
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
                <FieldLabel htmlFor="transaction-amount">{installments > 1 ? 'Valor total' : 'Valor'}</FieldLabel>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                    R$
                  </span>
                  <Input
                    {...field}
                    id="transaction-amount"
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
            name="date"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="transaction-date">
                  {repeat === 'installments' ? '1ª parcela' : repeat === 'monthly' ? 'Primeiro mês' : 'Data'}
                </FieldLabel>
                <Input {...field} id="transaction-date" type="date" aria-invalid={fieldState.invalid} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
        <Controller
          name="categoryId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="transaction-category">Categoria</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="transaction-category" className="w-full" aria-invalid={fieldState.invalid}>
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
          id="transaction-account"
          label={type === 'EXPENSE' ? 'Saiu de' : 'Entrou em'}
          accounts={accounts}
        />
        </div>

        {/* Repetição: só ao criar. Parcelado só em despesa. */}
        {!isEditing && (
          <div className="grid grid-cols-2 gap-4">
            <Controller
              name="repeat"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="transaction-repeat">Repetição</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="transaction-repeat" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(type === 'EXPENSE' ? (['once', 'installments', 'monthly'] as const) : (['once', 'monthly'] as const)).map(
                        (value) => (
                          <SelectItem key={value} value={value}>
                            {repeatLabels[value]}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />

            {repeat === 'installments' && (
              <Controller
                name="installments"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="transaction-installments">Parcelas</FieldLabel>
                    <Input
                      {...field}
                      value={String(field.value ?? '')}
                      id="transaction-installments"
                      type="number"
                      min={2}
                      max={60}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            )}

            {repeat !== 'once' && (
              <FieldDescription className="col-span-2">
                {repeat === 'monthly'
                  ? dateInput
                    ? `Entra sozinho todo dia ${Number(dateInput.slice(8))}${Number(dateInput.slice(8)) > 28 ? ' (ou no último dia, em mês mais curto)' : ''}, até você parar em Recorrentes.`
                    : 'Entra sozinho todo mês, até você parar em Recorrentes.'
                  : installments > 1 && amount
                    ? `${installments}x de ${formatMoney(Math.floor(amount / installments))}, uma por mês.`
                    : 'Cria um lançamento por mês, dividindo o valor.'}
              </FieldDescription>
            )}
          </div>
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
