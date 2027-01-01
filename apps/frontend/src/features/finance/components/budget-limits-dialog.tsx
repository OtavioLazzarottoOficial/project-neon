import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'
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
import { Input } from '@/components/ui/input'
import { updateCategory } from '@/features/finance/api/update-category'
import { CategoryLabel } from '@/features/finance/components/category-label'
import type { Category } from '@/features/finance/types'
import { formatMoney, parseMoney, toMoneyInput } from '@/features/finance/utils/money'
import { getApiErrorMessage } from '@/lib/api-client'

const MAX_BUDGET = 1_000_000_000 // R$ 10 milhões, em centavos

interface BudgetLimitsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: Category[]
  /** Quanto cada categoria já gastou no mês (para ajudar a escolher o limite). */
  spentById: Map<string, number>
  onSaved: () => Promise<void> | void
}

/** Limite por mês de todas as categorias de despesa, num só lugar. Vazio = sem limite. */
export function BudgetLimitsDialog(props: BudgetLimitsDialogProps) {
  const { open, onOpenChange } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Limites do mês</DialogTitle>
          <DialogDescription>
            Quanto você quer gastar, no máximo, em cada categoria por mês. Deixe vazio para não ter limite.
          </DialogDescription>
        </DialogHeader>
        {/* Montado só com o modal aberto: cada abertura começa dos limites atuais */}
        {open && <BudgetLimitsForm {...props} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function BudgetLimitsForm({ categories, spentById, onSaved, onDone }: BudgetLimitsDialogProps & { onDone: () => void }) {
  const expenseCategories = categories.filter((category) => category.type === 'EXPENSE')

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      expenseCategories.map((category) => [
        category.id,
        category.monthlyBudget ? toMoneyInput(category.monthlyBudget) : '',
      ]),
    ),
  )
  const [errors, setErrors] = useState<Record<string, boolean>>({})
  const [rootError, setRootError] = useState<string>()
  const [saving, setSaving] = useState(false)

  /** Centavos digitados (null = sem limite), ou undefined se o valor for inválido. */
  function budgetOf(id: string): number | null | undefined {
    const text = values[id]?.trim() ?? ''
    if (!text) return null
    const cents = parseMoney(text)
    return cents !== null && cents > 0 && cents <= MAX_BUDGET ? cents : undefined
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()

    const invalid = Object.fromEntries(expenseCategories.map((category) => [category.id, budgetOf(category.id) === undefined]))
    setErrors(invalid)
    const firstInvalid = expenseCategories.find((category) => invalid[category.id])
    if (firstInvalid) {
      // A lista rola: leva a pessoa até o campo com erro
      document.getElementById(`budget-${firstInvalid.id}`)?.focus()
      return
    }

    // Só salva as categorias cujo limite mudou
    const changed = expenseCategories.filter((category) => budgetOf(category.id) !== category.monthlyBudget)
    if (changed.length === 0) {
      onDone()
      return
    }

    setSaving(true)
    setRootError(undefined)
    try {
      await Promise.all(
        changed.map((category) =>
          updateCategory(category.id, {
            name: category.name,
            color: category.color,
            monthlyBudget: budgetOf(category.id)!,
          }),
        ),
      )
    } catch (error) {
      setRootError(getApiErrorMessage(error))
      setSaving(false)
      return
    }

    await onSaved()
    toast.success(changed.length === 1 ? 'Limite salvo.' : 'Limites salvos.')
    onDone()
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      {rootError && (
        <Alert variant="destructive">
          <AlertDescription>{rootError}</AlertDescription>
        </Alert>
      )}

      {expenseCategories.length === 0 ? (
        <p className="text-sm text-muted-foreground">Você ainda não tem categorias de despesa.</p>
      ) : (
        <ul className="-mx-1 grid max-h-[55vh] gap-3 overflow-y-auto px-1 py-1">
          {expenseCategories.map((category) => {
            const spent = spentById.get(category.id) ?? 0
            const inputId = `budget-${category.id}`
            return (
              <li key={category.id} className="grid grid-cols-[1fr_9rem] items-center gap-3">
                <label htmlFor={inputId} className="grid gap-0.5 text-sm">
                  <CategoryLabel category={category} />
                  <span className="pl-[18px] text-xs text-muted-foreground tabular-nums">
                    {spent > 0 ? `Gasto no mês: ${formatMoney(spent)}` : 'Nada gasto no mês'}
                  </span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                    R$
                  </span>
                  <Input
                    id={inputId}
                    inputMode="decimal"
                    placeholder="Sem limite"
                    className="pl-9 tabular-nums"
                    value={values[category.id] ?? ''}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, [category.id]: event.target.value }))
                      setErrors((current) => ({ ...current, [category.id]: false }))
                    }}
                    aria-invalid={errors[category.id] || undefined}
                    aria-describedby={errors[category.id] ? `${inputId}-error` : undefined}
                  />
                </div>
                {errors[category.id] && (
                  <p id={`${inputId}-error`} className="col-span-2 -mt-1 text-right text-xs text-destructive">
                    Informe um valor como 1.500,00 ou deixe vazio.
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving || expenseCategories.length === 0}>
          {saving ? 'Salvando...' : 'Salvar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
