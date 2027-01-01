import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatWeekRange, shiftDay, startOfWeek, today } from '@/utils/day'

interface WeekNavigatorProps {
  /** Segunda-feira da semana ("2026-12-28"). */
  week: string
  onChange: (week: string) => void
}

/** "‹ 28 de dez. a 3 de jan. ›", com atalho para voltar à semana atual. */
export function WeekNavigator({ week, onChange }: WeekNavigatorProps) {
  const current = startOfWeek(today())

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label="Semana anterior" onClick={() => onChange(shiftDay(week, -7))}>
        <ChevronLeft />
      </Button>
      <span className="min-w-40 text-center text-sm font-medium">{formatWeekRange(week)}</span>
      <Button variant="ghost" size="icon" aria-label="Próxima semana" onClick={() => onChange(shiftDay(week, 7))}>
        <ChevronRight />
      </Button>
      {week !== current && (
        <Button variant="outline" size="sm" className="ml-1" onClick={() => onChange(current)}>
          Esta semana
        </Button>
      )}
    </div>
  )
}
