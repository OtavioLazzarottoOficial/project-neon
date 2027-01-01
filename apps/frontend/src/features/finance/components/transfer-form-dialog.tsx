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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { createTransfer } from '@/features/finance/api/create-transfer'
import { AccountSelectField } from '@/features/finance/components/account-label'
import type { Account } from '@/features/finance/types'
import { parseMoney } from '@/features/finance/utils/money'
import { today } from '@/features/finance/utils/month'
import { getApiErrorMessage } from '@/lib/api-client'

const MAX_AMOUNT = 1_000_000_000 // R$ 10 milhões, em centavos

const transferFormSchema = z
  .object({
    fromAccountId: z.string().min(1, 'Escolha uma conta.'),
    toAccountId: z.string().min(1, 'Escolha uma conta.'),
    amount: z.string().refine((value) => {
      const cents = parseMoney(value)
      return cents !== null && cents > 0 && cents <= MAX_AMOUNT
    }, 'Informe um valor maior que zero, como 200,00.'),
    date: z.iso.date('Informe a data.'),
    description: z.string().trim().max(200, 'Use no máximo 200 caracteres.'),
  })
  .refine((data) => data.fromAccountId !== data.toAccountId, {
    message: 'Escolha uma conta diferente da de origem.',
    path: ['toAccountId'],
  })

type TransferForm = z.infer<typeof transferFormSchema>

interface TransferFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: Account[]
  onSaved: () => Promise<void> | void
}

/** Modal para mover dinheiro entre duas contas (saque, pagar a fatura do cartão, guardar na poupança). */
export function TransferFormDialog(props: TransferFormDialogProps) {
  const { open, onOpenChange } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transferir entre contas</DialogTitle>
          <DialogDescription>Não conta como despesa nem como receita: o dinheiro só muda de lugar.</DialogDescription>
        </DialogHeader>
        <TransferFormContent {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function TransferFormContent({ accounts, onSaved, onDone }: TransferFormDialogProps & { onDone: () => void }) {
  // Sugestão: da primeira conta comum para o primeiro cartão (pagar a fatura) ou para a segunda conta
  const from = accounts.find((account) => account.type !== 'CREDIT_CARD') ?? accounts[0]
  const to = accounts.find((account) => account.type === 'CREDIT_CARD') ?? accounts.find((account) => account !== from)

  const form = useForm<TransferForm>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: {
      fromAccountId: from?.id ?? '',
      toAccountId: to?.id ?? '',
      amount: '',
      date: today(),
      description: '',
    },
  })
  const { isSubmitting } = form.formState

  async function onSubmit(data: TransferForm) {
    try {
      await createTransfer({ ...data, amount: parseMoney(data.amount)! })
    } catch (error) {
      const body = (error instanceof AxiosError ? error.response?.data : undefined) as
        | { errors?: Record<string, string[]> }
        | undefined
      if (body?.errors?.toAccountId) {
        form.setError('toAccountId', { message: 'Escolha uma conta válida e diferente da de origem.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved()
    toast.success('Transferência registrada.')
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

        <div className="grid grid-cols-2 gap-4">
          <AccountSelectField control={form.control} name="fromAccountId" id="transfer-from" label="De" accounts={accounts} />
          <AccountSelectField control={form.control} name="toAccountId" id="transfer-to" label="Para" accounts={accounts} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Controller
            name="amount"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="transfer-amount">Valor</FieldLabel>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                    R$
                  </span>
                  <Input
                    {...field}
                    id="transfer-amount"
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
                <FieldLabel htmlFor="transfer-date">Data</FieldLabel>
                <Input {...field} id="transfer-date" type="date" aria-invalid={fieldState.invalid} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>

        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="transfer-description">Descrição (opcional)</FieldLabel>
              <Input
                {...field}
                id="transfer-description"
                placeholder="Ex.: Pagamento da fatura"
                maxLength={200}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isSubmitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Transferir'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}
