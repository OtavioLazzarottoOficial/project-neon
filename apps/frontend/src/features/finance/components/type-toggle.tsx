import { Button } from '@/components/ui/button'
import type { TransactionType } from '@/features/finance/types'
import { transactionTypeLabels } from '@/features/finance/utils/labels'
import { cn } from '@/lib/utils'

interface TypeToggleProps {
  value: TransactionType
  onChange: (type: TransactionType) => void
  disabled?: boolean
}

/** Escolha entre despesa e receita, lado a lado. */
export function TypeToggle({ value, onChange, disabled }: TypeToggleProps) {
  return (
    <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
      {(['EXPENSE', 'INCOME'] as const).map((type) => (
        <Button
          key={type}
          type="button"
          role="radio"
          aria-checked={value === type}
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={() => onChange(type)}
          className={cn(
            'text-muted-foreground',
            value === type && 'bg-background text-foreground shadow-sm hover:bg-background',
          )}
        >
          {transactionTypeLabels[type].singular}
        </Button>
      ))}
    </div>
  )
}
