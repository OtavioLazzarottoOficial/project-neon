import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createTask } from '@/features/tasks/api/create-task'
import { updateTask } from '@/features/tasks/api/update-task'
import { WeekdayPicker } from '@/components/weekday-picker'
import type { Task } from '@/features/tasks/types'
import { formatWeekdays } from '@/utils/weekdays'
import { getApiErrorMessage } from '@/lib/api-client'

const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Diga o que precisa fazer.').max(120, 'Use no máximo 120 caracteres.'),
  date: z.iso.date('Escolha o dia.'),
  /** "" = sem horário. */
  time: z.string().regex(/^(\d{2}:\d{2})?$/, 'Use um horário como 07:30.'),
  important: z.boolean(),
  weekdays: z.array(z.number()),
  notes: z.string().max(1000, 'Use no máximo 1000 caracteres.'),
})

type TaskFormValues = z.infer<typeof taskFormSchema>

interface TaskFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Tarefa a editar; sem ela, cria uma nova. */
  task?: Task
  /** Dia sugerido para a tarefa nova (o dia que está aberto na tela). */
  defaultDate: string
  onSaved: () => Promise<void> | void
}

/** Modal para criar ou editar uma tarefa. */
export function TaskFormDialog({ open, onOpenChange, task, defaultDate, onSaved }: TaskFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{task ? 'Editar tarefa' : 'Nova tarefa'}</DialogTitle>
          <DialogDescription>
            {task?.repeats ? 'Vale para todos os dias em que ela aparece.' : 'O que você quer fazer e quando.'}
          </DialogDescription>
        </DialogHeader>
        {/* O formulário só existe aberto: sempre começa com os valores certos */}
        {open && <TaskForm task={task} defaultDate={defaultDate} onSaved={onSaved} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

interface TaskFormProps {
  task?: Task
  defaultDate: string
  onSaved: () => Promise<void> | void
  onDone: () => void
}

function TaskForm({ task, defaultDate, onSaved, onDone }: TaskFormProps) {
  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: task?.title ?? '',
      date: task?.date ?? defaultDate,
      time: task?.time ?? '',
      important: task?.important ?? false,
      weekdays: task?.weekdays ?? [],
      notes: task?.notes ?? '',
    },
  })

  const repeats = useWatch({ control: form.control, name: 'weekdays' }).length > 0
  const { isSubmitting } = form.formState

  async function onSubmit(values: TaskFormValues) {
    const data = {
      title: values.title,
      date: values.date,
      time: values.time || null,
      important: values.important,
      weekdays: values.weekdays,
      notes: values.notes.trim() || null,
    }
    try {
      if (task) await updateTask(task.id, data)
      else await createTask(data)
    } catch (error) {
      form.setError('root', { message: getApiErrorMessage(error) })
      return
    }

    await onSaved()
    toast.success(
      task
        ? 'Tarefa atualizada.'
        : data.weekdays.length > 0
          ? `Tarefa criada: ${formatWeekdays(data.weekdays).toLowerCase()}.`
          : 'Tarefa criada.',
    )
    onDone()
  }

  const rootError = form.formState.errors.root?.message

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        {rootError && (
          <Alert variant="destructive">
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        )}

        <Controller
          name="title"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="task-title">Tarefa</FieldLabel>
              <Input
                {...field}
                id="task-title"
                placeholder="Ex.: Ir à academia"
                maxLength={120}
                autoFocus
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <Controller
            name="date"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="task-date">{repeats ? 'Começa em' : 'Dia'}</FieldLabel>
                <Input {...field} id="task-date" type="date" aria-invalid={fieldState.invalid} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="time"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="task-time">Horário</FieldLabel>
                <Input {...field} id="task-time" type="time" aria-invalid={fieldState.invalid} />
                {fieldState.invalid ? (
                  <FieldError errors={[fieldState.error]} />
                ) : (
                  <FieldDescription>Opcional.</FieldDescription>
                )}
              </Field>
            )}
          />
        </div>

        <Controller
          name="weekdays"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="task-weekdays">Repetir</FieldLabel>
              <WeekdayPicker id="task-weekdays" value={field.value} onChange={field.onChange} noneLabel="Não repete" />
              <FieldDescription>
                {repeats
                  ? `${formatWeekdays(field.value)}. Cada dia é marcado como feito separadamente.`
                  : 'Não repete: fica só no dia escolhido.'}
              </FieldDescription>
            </Field>
          )}
        />

        <Controller
          name="important"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <Checkbox id="task-important" checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
              <FieldLabel htmlFor="task-important" className="font-normal">
                Importante (aparece primeiro no dia)
              </FieldLabel>
            </Field>
          )}
        />

        <Controller
          name="notes"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="task-notes">Observações</FieldLabel>
              <Textarea
                {...field}
                id="task-notes"
                rows={3}
                maxLength={1000}
                placeholder="Opcional"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>

      <DialogFooter className="mt-6">
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isSubmitting}>
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : 'Salvar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
