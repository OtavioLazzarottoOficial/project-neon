import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { currentMonth, formatMonth, shiftMonth } from '@/utils/month'

interface MonthNavigatorProps {
  month: string
  onChange: (month: string) => void
}

/** "‹ dezembro de 2026 ›", com atalho para voltar ao mês atual. */
export function MonthNavigator({ month, onChange }: MonthNavigatorProps) {
  const isCurrent = month === currentMonth()

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronLeft />
      </Button>
      {/* "Dezembro de 2026": maiúscula só na primeira letra */}
      <span className="min-w-36 text-center text-sm font-medium first-letter:uppercase">{formatMonth(month)}</span>
      <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => onChange(shiftMonth(month, 1))}>
        <ChevronRight />
      </Button>
      {!isCurrent && (
        <Button variant="outline" size="sm" className="ml-1" onClick={() => onChange(currentMonth())}>
          Mês atual
        </Button>
      )}
    </div>
  )
}
