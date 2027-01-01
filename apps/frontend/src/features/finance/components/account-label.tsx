import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CategoryDot } from '@/features/finance/components/category-label'
import type { Account } from '@/features/finance/types'

/** Cor + nome da conta, para tabelas e seletores. */
export function AccountLabel({ account }: { account: Account | undefined }) {
  if (!account) return <span className="text-muted-foreground">Sem conta</span>

  return (
    <span className="inline-flex items-center gap-2">
      <CategoryDot color={account.color} className="rounded-[3px]" />
      {account.name}
    </span>
  )
}

interface AccountSelectFieldProps<T extends FieldValues, TOutput extends FieldValues> {
  control: Control<T, unknown, TOutput>
  name: Path<T>
  id: string
  label: string
  accounts: Account[]
}

/** Campo de formulário para escolher uma conta. */
export function AccountSelectField<T extends FieldValues, TOutput extends FieldValues = T>({
  control,
  name,
  id,
  label,
  accounts,
}: AccountSelectFieldProps<T, TOutput>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger id={id} className="w-full" aria-invalid={fieldState.invalid}>
              <SelectValue placeholder="Escolha uma conta" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  <AccountLabel account={account} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )
}
