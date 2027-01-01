import type { Category, CategoryColor } from '@/features/finance/types'
import { categoryColorClasses } from '@/features/finance/utils/category-colors'
import { cn } from '@/lib/utils'

/** Bolinha com a cor da categoria. */
export function CategoryDot({ color, className }: { color: CategoryColor; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-2.5 shrink-0 rounded-full', categoryColorClasses[color], className)} />
}

/** Cor + nome da categoria, para tabelas e seletores. */
export function CategoryLabel({ category }: { category: Category | undefined }) {
  if (!category) return <span className="text-muted-foreground">Sem categoria</span>

  return (
    <span className="inline-flex items-center gap-2">
      <CategoryDot color={category.color} />
      {category.name}
    </span>
  )
}
