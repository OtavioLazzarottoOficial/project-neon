import { Search, Video } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { InputWithIcon } from '@/components/input-with-icon'
import type { Exercise, MuscleGroup } from '@/features/fitness/types'
import { MUSCLE_GROUPS } from '@/features/fitness/utils/muscle-groups'
import { cn } from '@/lib/utils'
import { searchKey } from '@/utils/search'

interface ExerciseBrowserProps {
  exercises: Exercise[]
  onSelect: (exercise: Exercise) => void
  /** Ação extra em cada linha (ex.: menu de editar e apagar). */
  renderAction?: (exercise: Exercise) => ReactNode
  /** Embaixo da lista (ex.: criar o exercício buscado). Recebe o texto buscado. */
  footer?: (query: string) => ReactNode
  /** Classe da área que rola (no modal, altura limitada). */
  listClassName?: string
  autoFocus?: boolean
}

/** Busca (sem acento) e filtro por grupo muscular, com a lista agrupada por grupo. */
export function ExerciseBrowser({ exercises, onSelect, renderAction, footer, listClassName, autoFocus }: ExerciseBrowserProps) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<MuscleGroup | null>(null)

  const key = searchKey(query)
  const matches = exercises.filter(
    (exercise) => (!group || exercise.muscleGroup === group) && (!key || searchKey(exercise.name).includes(key)),
  )
  const sections = MUSCLE_GROUPS.map((item) => ({
    ...item,
    items: matches.filter((exercise) => exercise.muscleGroup === item.value),
  })).filter((section) => section.items.length > 0)
  const present = new Set(exercises.map((exercise) => exercise.muscleGroup))

  return (
    <div className="grid gap-3">
      <InputWithIcon
        icon={Search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar exercício"
        aria-label="Buscar exercício"
        autoFocus={autoFocus}
      />

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Grupo muscular">
        {[{ value: null, label: 'Todos' }, ...MUSCLE_GROUPS.filter((item) => present.has(item.value))].map((item) => (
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
        {sections.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Nenhum exercício encontrado.</p>}
        {sections.map((section) => (
          <section key={section.value} aria-label={section.label}>
            <h3 className="mb-1 px-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{section.label}</h3>
            <ul className="grid">
              {section.items.map((exercise) => (
                <li key={exercise.id} className="flex items-center rounded-lg hover:bg-accent">
                  <button
                    type="button"
                    onClick={() => onSelect(exercise)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="truncate">{exercise.name}</span>
                    {exercise.videoUrl && <Video className="size-3.5 shrink-0 text-primary" aria-label="tem vídeo" />}
                  </button>
                  {renderAction?.(exercise)}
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
