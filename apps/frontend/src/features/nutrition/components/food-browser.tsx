import { Search } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { InputWithIcon } from '@/components/input-with-icon'
import type { Food, FoodGroup } from '@/features/nutrition/types'
import { FOOD_GROUPS } from '@/features/nutrition/utils/labels'
import { formatKcal } from '@/features/nutrition/utils/nutrients'
import { cn } from '@/lib/utils'
import { searchKey } from '@/utils/search'

interface FoodBrowserProps {
  foods: Food[]
  onSelect: (food: Food) => void
  /** Ação extra em cada linha (ex.: menu de editar e apagar). */
  renderAction?: (food: Food) => ReactNode
  /** Embaixo da lista (ex.: criar o alimento buscado). Recebe o texto buscado. */
  footer?: (query: string) => ReactNode
  listClassName?: string
  autoFocus?: boolean
}

/** Busca (sem acento) e filtro por grupo, com a lista agrupada e as calorias de 100 g. */
export function FoodBrowser({ foods, onSelect, renderAction, footer, listClassName, autoFocus }: FoodBrowserProps) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<FoodGroup | null>(null)

  const key = searchKey(query)
  const matches = foods.filter((food) => (!group || food.group === group) && (!key || searchKey(food.name).includes(key)))
  const sections = FOOD_GROUPS.map((item) => ({ ...item, items: matches.filter((food) => food.group === item.value) })).filter(
    (section) => section.items.length > 0,
  )
  const present = new Set(foods.map((food) => food.group))

  return (
    <div className="grid gap-3">
      <InputWithIcon
        icon={Search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar alimento"
        aria-label="Buscar alimento"
        autoFocus={autoFocus}
      />

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Grupo de alimentos">
        {[{ value: null, label: 'Todos' }, ...FOOD_GROUPS.filter((item) => present.has(item.value))].map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={group === item.value}
            onClick={() => setGroup(item.value)}
            className={cn(
              'h-7 shrink-0 rounded-full border px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              group === item.value && 'border-primary bg-primary text-primary-foreground hover:text-primary-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className={cn('grid gap-4', listClassName)}>
        {sections.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Nenhum alimento encontrado.</p>}
        {sections.map((section) => (
          <section key={section.value} aria-label={section.label}>
            <h3 className="mb-1 px-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{section.label}</h3>
            <ul className="grid">
              {section.items.map((food) => (
                <li key={food.id} className="flex items-center rounded-lg hover:bg-accent">
                  <button
                    type="button"
                    onClick={() => onSelect(food)}
                    className="flex min-w-0 flex-1 items-baseline justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="truncate">{food.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatKcal(food.calories)} / 100 g</span>
                  </button>
                  {renderAction?.(food)}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {footer?.(query.trim())}
      </div>
    </div>
  )
}
