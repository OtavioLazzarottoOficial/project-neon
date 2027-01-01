import { CalendarClock, Clock, MoreHorizontal, Repeat, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Task } from '@/features/tasks/types'
import { formatWeekdays } from '@/utils/weekdays'
import { cn } from '@/lib/utils'
import { formatDayShort } from '@/utils/day'

interface TaskItemProps {
  task: Task
  done: boolean
  /** Atrasada: mostra o dia original e a opção de passar para hoje. */
  overdue?: boolean
  onToggle: (done: boolean) => void
  onEdit: () => void
  onDelete: () => void
  onMoveToToday?: () => void
}

/** Uma linha da lista: caixa de feito, título e os detalhes (horário, repetição, observações). */
export function TaskItem({ task, done, overdue, onToggle, onEdit, onDelete, onMoveToToday }: TaskItemProps) {
  const checkboxId = `task-${task.id}${overdue ? '-overdue' : ''}`

  return (
    <li className="flex items-start gap-3 py-3">
      <Checkbox
        id={checkboxId}
        className="mt-0.5 size-5"
        checked={done}
        onCheckedChange={(checked) => onToggle(checked === true)}
        aria-label={done ? `Desmarcar “${task.title}”` : `Marcar “${task.title}” como feita`}
      />
      <div className="grid min-w-0 flex-1 gap-1">
        <label
          htmlFor={checkboxId}
          className={cn('flex cursor-pointer items-center gap-1.5 font-medium', done && 'text-muted-foreground line-through')}
        >
          {task.important && <Star className="size-4 shrink-0 fill-warning text-warning" aria-label="Importante" />}
          <span className="truncate">{task.title}</span>
        </label>
        {(task.time || task.repeats || overdue) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {overdue && (
              <span className="flex items-center gap-1 text-destructive">
                <CalendarClock className="size-3.5" />
                {formatDayShort(task.date)}
              </span>
            )}
            {task.time && (
              <span className="flex items-center gap-1 tabular-nums">
                <Clock className="size-3.5" />
                {task.time}
              </span>
            )}
            {task.repeats && (
              <span className="flex items-center gap-1">
                <Repeat className="size-3.5" />
                {formatWeekdays(task.weekdays)}
              </span>
            )}
          </div>
        )}
        {task.notes && <p className="line-clamp-2 text-sm whitespace-pre-line text-muted-foreground">{task.notes}</p>}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="-my-1" aria-label={`Ações para ${task.title}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {onMoveToToday && <DropdownMenuItem onSelect={onMoveToToday}>Passar para hoje</DropdownMenuItem>}
          <DropdownMenuItem onSelect={onEdit}>Editar</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            Apagar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
