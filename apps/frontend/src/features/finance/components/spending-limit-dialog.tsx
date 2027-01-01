import { zodResolver } from '@hookform/resolvers/zod'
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
import { setSpendingLimit } from '@/features/finance/api/set-spending-limit'
import type { Dashboard } from '@/features/finance/types'
import { formatMoney, parseMoney, toMoneyInput } from '@/features/finance/utils/money'
import { formatMonth } from '@/features/finance/utils/month'
import { getApiErrorMessage } from '@/lib/api-client'

const MAX_LIMIT = 1_000_000_000 // R$ 10 milhões, em centavos

/** Valor como digitado ("4.000,00"); vazio = sem limite. */
const limitInput = z.string().refine((value) => {
  if (!value.trim()) return true
  const cents = parseMoney(value)
  return cents !== null && cents > 0 && cents <= MAX_LIMIT
}, 'Informe um valor maior que zero, como 4.000,00, ou deixe vazio.')

const spendingLimitFormSchema = z.object({ everyMonth: limitInput, thisMonth: limitInput })

type SpendingLimitForm = z.infer<typeof spendingLimitFormSchema>

interface SpendingLimitDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Mês do painel, "2026-12". */
  month: string
  spendingLimit: Dashboard['spendingLimit']
  /** Receitas do mês, para ajudar a escolher o valor. */
  income: number
  onSaved: () => Promise<void> | void
}

/** Modal do limite de gastos total: um valor para todo mês e, se quiser, outro só para o mês do painel. */
export function SpendingLimitDialog(props: SpendingLimitDialogProps) {
  const { open, onOpenChange } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Limite de gastos</DialogTitle>
          <DialogDescription>
            Quanto você quer gastar no máximo por mês, somando todas as despesas.
          </DialogDescription>
        </DialogHeader>
        {/* Montado só com o modal aberto: sempre começa dos valores salvos */}
        {open && <SpendingLimitFormContent {...props} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function SpendingLimitFormContent({
  month,
  spendingLimit,
  income,
  onSaved,
  onDone,
}: SpendingLimitDialogProps & { onDone: () => void }) {
  const initial = {
    everyMonth: spendingLimit.default ? toMoneyInput(spendingLimit.default) : '',
    thisMonth: spendingLimit.month ? toMoneyInput(spendingLimit.month) : '',
  }
  const form = useForm<SpendingLimitForm>({ resolver: zodResolver(spendingLimitFormSchema), defaultValues: initial })
  const { isSubmitting } = form.formState
  const monthName = formatMonth(month)

  async function onSubmit(data: SpendingLimitForm) {
    const toCents = (value: string) => (value.trim() ? parseMoney(value) : null)
    const everyMonth = toCents(data.everyMonth)
    const thisMonth = toCents(data.thisMonth)

    try {
      // Só grava o que mudou
      if (everyMonth !== spendingLimit.default) await setSpendingLimit({ amount: everyMonth })
      if (thisMonth !== spendingLimit.month) await setSpendingLimit({ month, amount: thisMonth })
    } catch (error) {
      form.setError('root', { message: getApiErrorMessage(error) })
      return
    }

    await onSaved()
    toast.success(everyMonth === null && thisMonth === null ? 'Limite de gastos removido.' : 'Limite de gastos salvo.')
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

        <LimitField
          control={form.control}
          name="everyMonth"
          label="Limite de todo mês"
          placeholder="Sem limite"
          description={
            income > 0
              ? `Em ${monthName} você recebeu ${formatMoney(income)}. Ex.: limite de 4.000,00 para guardar o resto.`
              : 'Ex.: ganha R$ 5.500,00 e quer gastar no máximo R$ 4.000,00.'
          }
        />

        <LimitField
          control={form.control}
          name="thisMonth"
          label={`Só em ${monthName}`}
          placeholder="Igual ao de todo mês"
          description="Opcional: um valor diferente só neste mês (ex.: dezembro com festas). Vazio usa o de todo mês."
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

interface LimitFieldProps {
  control: ReturnType<typeof useForm<SpendingLimitForm>>['control']
  name: keyof SpendingLimitForm
  label: string
  placeholder: string
  description: string
}

function LimitField({ control, name, label, placeholder, description }: LimitFieldProps) {
  const id = `spending-limit-${name}`
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id} className="first-letter:uppercase">
            {label}
          </FieldLabel>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
              R$
            </span>
            <Input
              {...field}
              id={id}
              inputMode="decimal"
              placeholder={placeholder}
              className="pl-9"
              aria-invalid={fieldState.invalid}
            />
          </div>
          <FieldDescription>{description}</FieldDescription>
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )
}
