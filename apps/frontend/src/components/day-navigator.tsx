import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDayLong, shiftDay, today } from '@/utils/day'

interface DayNavigatorProps {
  date: string
  onChange: (date: string) => void
}

/** "‹ terça-feira, 29 de dezembro ›", com atalho para voltar a hoje. */
export function DayNavigator({ date, onChange }: DayNavigatorProps) {
  const isToday = date === today()

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button variant="ghost" size="icon" aria-label="Dia anterior" onClick={() => onChange(shiftDay(date, -1))}>
        <ChevronLeft />
      </Button>
      <span className="min-w-52 text-center text-sm font-medium first-letter:uppercase">
        {isToday ? `Hoje, ${formatDayLong(date)}` : formatDayLong(date)}
      </span>
      <Button variant="ghost" size="icon" aria-label="Próximo dia" onClick={() => onChange(shiftDay(date, 1))}>
        <ChevronRight />
      </Button>
      {!isToday && (
        <Button variant="outline" size="sm" className="ml-1" onClick={() => onChange(today())}>
          Hoje
        </Button>
      )}
    </div>
  )
}
