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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createAccount } from '@/features/finance/api/create-account'
import { updateAccount } from '@/features/finance/api/update-account'
import { ColorPicker } from '@/features/finance/components/color-picker'
import { type Account, accountTypeSchema, categoryColorSchema } from '@/features/finance/types'
import { accountTypeLabels } from '@/features/finance/utils/labels'
import { parseSignedMoney, toMoneyInput } from '@/features/finance/utils/money'
import { getApiErrorMessage } from '@/lib/api-client'

const MAX_BALANCE = 1_000_000_000 // R$ 10 milhões, em centavos

const accountFormSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome à conta.').max(60, 'Use no máximo 60 caracteres.'),
  type: accountTypeSchema,
  color: categoryColorSchema,
  /** Como digitado ("1.500,00", "-150,00"); vazio = zero. */
  balance: z.string().refine((value) => {
    if (!value.trim()) return true
    const cents = parseSignedMoney(value)
    return cents !== null && Math.abs(cents) <= MAX_BALANCE
  }, 'Informe um valor como 1.500,00 (ou -150,00), ou deixe vazio.'),
})

type AccountForm = z.infer<typeof accountFormSchema>

interface AccountFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Conta a editar; sem ela, cria uma nova. */
  account?: Account
  onSaved: () => Promise<void> | void
}

/** Modal para criar ou editar uma conta: nome, tipo, cor e saldo inicial. */
export function AccountFormDialog(props: AccountFormDialogProps) {
  const { open, onOpenChange, account } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{account ? 'Editar conta' : 'Nova conta'}</DialogTitle>
          <DialogDescription>
            {account ? 'Mude o nome, o tipo, a cor ou o saldo inicial.' : 'Uma conta do banco, uma carteira ou um cartão.'}
          </DialogDescription>
        </DialogHeader>
        <AccountFormContent {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function AccountFormContent({ account, onSaved, onDone }: AccountFormDialogProps & { onDone: () => void }) {
  // No cartão o campo é a fatura (quanto deve), guardada como saldo negativo
  const isCard = account?.type === 'CREDIT_CARD'
  const shownBalance = account ? (isCard ? -account.initialBalance : account.initialBalance) : 0

  const form = useForm<AccountForm>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: {
      name: account?.name ?? '',
      type: account?.type ?? 'CHECKING',
      color: account?.color ?? 'indigo',
      balance: shownBalance ? toMoneyInput(shownBalance) : '',
    },
  })
  const type = useWatch({ control: form.control, name: 'type' })
  const { isSubmitting } = form.formState

  async function onSubmit(data: AccountForm) {
    const typed = data.balance.trim() ? parseSignedMoney(data.balance)! : 0
    const payload = {
      name: data.name,
      type: data.type,
      color: data.color,
      initialBalance: data.type === 'CREDIT_CARD' ? -typed : typed,
    }

    try {
      if (account) await updateAccount(account.id, payload)
      else await createAccount(payload)
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('name', { message: 'Você já tem uma conta com esse nome.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved()
    toast.success(account ? 'Conta atualizada.' : 'Conta criada.')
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

        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="account-name">Nome</FieldLabel>
              <Input
                {...field}
                id="account-name"
                placeholder="Ex.: Nubank, Carteira"
                maxLength={60}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="type"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="account-type">Tipo</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="account-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {accountTypeSchema.options.map((value) => (
                    <SelectItem key={value} value={value}>
                      {accountTypeLabels[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />

        <Controller
          name="color"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel id="account-color-label">Cor</FieldLabel>
              <ColorPicker value={field.value} onChange={field.onChange} labelledBy="account-color-label" />
            </Field>
          )}
        />

        <Controller
          name="balance"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="account-balance">{type === 'CREDIT_CARD' ? 'Fatura inicial' : 'Saldo inicial'}</FieldLabel>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                  R$
                </span>
                <Input
                  {...field}
                  id="account-balance"
                  inputMode="decimal"
                  placeholder="0,00"
                  className="pl-9"
                  aria-invalid={fieldState.invalid}
                />
              </div>
              <FieldDescription>
                {type === 'CREDIT_CARD'
                  ? 'Quanto você já devia no cartão antes dos gastos que vai registrar aqui.'
                  : 'Quanto havia na conta antes dos lançamentos que vai registrar aqui.'}
              </FieldDescription>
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
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}
