import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'

const options = [
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'light', label: 'Claro', icon: Sun },
] as const

/** Escolha entre o tema escuro (padrão) e o claro; fica guardada no navegador. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  // Antes de ler o que está guardado, vale o padrão (escuro)
  const current = resolvedTheme === 'light' ? 'light' : 'dark'

  return (
    <div role="radiogroup" aria-label="Tema" className={cn('inline-flex items-center gap-0.5 rounded-full border bg-muted p-0.5', className)}>
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={current === value}
          aria-label={`Tema ${label.toLowerCase()}`}
          title={`Tema ${label.toLowerCase()}`}
          onClick={() => setTheme(value)}
          className={cn(
            'flex size-7 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
            current === value && 'bg-background text-foreground shadow-sm',
          )}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  )
}
