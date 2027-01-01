import { Check } from 'lucide-react'
import { type CategoryColor, categoryColorSchema } from '@/features/finance/types'
import { categoryColorClasses, categoryColorNames } from '@/features/finance/utils/category-colors'
import { cn } from '@/lib/utils'

interface ColorPickerProps {
  value: CategoryColor
  onChange: (color: CategoryColor) => void
  /** Id do rótulo do campo (para leitores de tela). */
  labelledBy: string
}

/** Bolinhas para escolher a cor de uma categoria ou conta. */
export function ColorPicker({ value, onChange, labelledBy }: ColorPickerProps) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
      {categoryColorSchema.options.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={categoryColorNames[color]}
          title={categoryColorNames[color]}
          onClick={() => onChange(color)}
          className={cn(
            'flex size-7 items-center justify-center rounded-full text-white ring-offset-2 ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring',
            categoryColorClasses[color],
            value === color && 'ring-2 ring-foreground',
          )}
        >
          {value === color && <Check className="size-4" />}
        </button>
      ))}
    </div>
  )
}
