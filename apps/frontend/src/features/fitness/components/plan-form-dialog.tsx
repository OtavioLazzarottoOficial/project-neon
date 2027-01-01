import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { ArrowDown, ArrowUp, ChevronsUpDown, Dumbbell, HeartPulse, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Controller, type UseFormReturn, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { WeekdayPicker } from '@/components/weekday-picker'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { createWorkoutPlan } from '@/features/fitness/api/create-workout-plan'
import { updateWorkoutPlan } from '@/features/fitness/api/update-workout-plan'
import { ExercisePickerDialog } from '@/features/fitness/components/exercise-picker-dialog'
import type { Exercise, PlanExercise, WorkoutPlan, WorkoutPlanData } from '@/features/fitness/types'
import { parseDecimalInput, parseIntegerInput, toDecimalInput } from '@/features/fitness/utils/units'
import { getApiErrorMessage } from '@/lib/api-client'
import { cn } from '@/lib/utils'

/** Série como digitada: repetições e carga em kg. */
const setFormSchema = z.object({ reps: z.string(), weight: z.string() })

/** Campos como digitados (texto); a conversão para gramas, segundos e metros acontece ao salvar. */
const exerciseFormSchema = z
  .object({
    id: z.string().optional(),
    /** Exercício da lista; null nas fichas antigas, com o nome digitado. */
    exerciseId: z.string().nullable(),
    name: z.string().trim().min(1, 'Escolha o exercício.').max(80, 'Use no máximo 80 caracteres.'),
    kind: z.enum(['STRENGTH', 'CARDIO']),
    /** Com carga: uma linha por série. Cardio: vazio. */
    sets: z.array(setFormSchema),
    /** segundos */
    rest: z.string(),
    /** minutos */
    duration: z.string(),
    /** km */
    distance: z.string(),
  })
  .superRefine((exercise, ctx) => {
    const check = (path: string | (string | number)[], ok: boolean, message: string) => {
      if (!ok) ctx.addIssue({ code: 'custom', path: Array.isArray(path) ? path : [path], message })
    }
    const between = (value: number | null | undefined, min: number, max: number, required: boolean) =>
      value === undefined ? false : value === null ? !required : value >= min && value <= max

    if (exercise.kind === 'STRENGTH') {
      check('sets', exercise.sets.length >= 1 && exercise.sets.length <= 20, 'De 1 a 20 séries.')
      exercise.sets.forEach((set, index) => {
        check(['sets', index, 'reps'], between(parseIntegerInput(set.reps), 1, 100, true), 'De 1 a 100.')
        check(['sets', index, 'weight'], between(parseDecimalInput(set.weight, 1000), 0, 1_000_000, false), 'Até 1.000 kg.')
      })
      check('rest', between(parseIntegerInput(exercise.rest), 0, 900, false), 'Até 900 s.')
    } else {
      check('duration', between(parseDecimalInput(exercise.duration, 60), 0, 86_400, false), 'Até 1.440 min.')
      check('distance', between(parseDecimalInput(exercise.distance, 1000), 0, 1_000_000, false), 'Até 1.000 km.')
    }
  })

const planFormSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome à ficha, como "Treino A".').max(60, 'Use no máximo 60 caracteres.'),
  weekdays: z.array(z.number()),
  exercises: z.array(exerciseFormSchema).min(1, 'Coloque pelo menos um exercício.').max(30, 'No máximo 30 exercícios.'),
})

type PlanForm = z.infer<typeof planFormSchema>
type ExerciseForm = PlanForm['exercises'][number]

/** Exercício recém-escolhido, com valores comuns para começar. */
const fromList = (exercise: Exercise): ExerciseForm => {
  const strength = exercise.kind === 'STRENGTH'
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    kind: exercise.kind,
    sets: strength ? Array.from({ length: 3 }, () => ({ reps: '12', weight: '' })) : [],
    rest: strength ? '60' : '',
    duration: '',
    distance: '',
  }
}

const toForm = (exercise: PlanExercise): ExerciseForm => ({
  id: exercise.id,
  exerciseId: exercise.exerciseId,
  name: exercise.name,
  kind: exercise.kind,
  sets: exercise.sets.map((set) => ({
    reps: set.reps.toString(),
    weight: set.weight === null ? '' : toDecimalInput(set.weight, 1000),
  })),
  rest: exercise.restSeconds?.toString() ?? '',
  duration: exercise.durationSeconds === null ? '' : toDecimalInput(exercise.durationSeconds, 60),
  distance: exercise.distanceMeters === null ? '' : toDecimalInput(exercise.distanceMeters, 1000),
})

/** Já validado pelo formulário: os números são válidos. */
function toApi(exercise: ExerciseForm): WorkoutPlanData['exercises'][number] {
  const strength = exercise.kind === 'STRENGTH'
  return {
    id: exercise.id,
    exerciseId: exercise.exerciseId,
    name: exercise.name.trim(),
    kind: exercise.kind,
    sets: strength
      ? exercise.sets.map((set) => ({ reps: parseIntegerInput(set.reps) ?? 1, weight: parseDecimalInput(set.weight, 1000) ?? null }))
      : [],
    restSeconds: strength ? (parseIntegerInput(exercise.rest) ?? null) : null,
    durationSeconds: strength ? null : (parseDecimalInput(exercise.duration, 60) ?? null),
    distanceMeters: strength ? null : (parseDecimalInput(exercise.distance, 1000) ?? null),
  }
}

interface PlanFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Ficha a editar; sem ela, cria uma nova. */
  plan?: WorkoutPlan
  /** Lista de exercícios do usuário, para escolher. */
  exercises: Exercise[]
  onSaved: () => Promise<void> | void
}

/** Modal para criar ou editar uma ficha: nome, dias da semana e exercícios na ordem em que são feitos. */
export function PlanFormDialog(props: PlanFormDialogProps) {
  const { open, onOpenChange, plan } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{plan ? 'Editar ficha' : 'Nova ficha'}</DialogTitle>
          <DialogDescription>
            Escolha os exercícios da sua lista, na ordem em que você faz. Cada série pode ter as suas repetições e carga;
            a carga é só uma sugestão: no treino vale a da mesma série da última vez.
          </DialogDescription>
        </DialogHeader>
        <PlanFormContent {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function PlanFormContent({ plan, exercises: initialList, onSaved, onDone }: PlanFormDialogProps & { onDone: () => void }) {
  const form = useForm<PlanForm>({
    resolver: zodResolver(planFormSchema),
    defaultValues: {
      name: plan?.name ?? '',
      weekdays: plan?.weekdays ?? [],
      exercises: plan ? plan.exercises.map(toForm) : [],
    },
  })
  const exercises = useFieldArray({ control: form.control, name: 'exercises' })
  // A lista ganha os exercícios criados no seletor, sem esperar recarregar a tela
  const [list, setList] = useState(initialList)
  /** Linha que o seletor vai trocar; 'new' = acrescentar no fim. */
  const [picking, setPicking] = useState<number | 'new' | null>(null)

  function pick(exercise: Exercise) {
    if (picking === 'new' || picking === null) {
      exercises.append(fromList(exercise))
      return
    }
    const current = form.getValues(`exercises.${picking}`)
    // Mesmo tipo: troca só o exercício e mantém os números; tipo diferente: começa do padrão
    form.setValue(
      `exercises.${picking}`,
      current.kind === exercise.kind ? { ...current, exerciseId: exercise.id, name: exercise.name } : { ...fromList(exercise), id: current.id },
      { shouldValidate: true },
    )
  }
  const { isSubmitting } = form.formState

  async function onSubmit(data: PlanForm) {
    const body: WorkoutPlanData = { name: data.name.trim(), weekdays: data.weekdays, exercises: data.exercises.map(toApi) }
    try {
      if (plan) await updateWorkoutPlan(plan.id, body)
      else await createWorkoutPlan(body)
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('name', { message: 'Você já tem uma ficha com esse nome.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved()
    toast.success(plan ? 'Ficha atualizada.' : 'Ficha criada.')
    onDone()
  }

  const rootError = form.formState.errors.root?.message
  const listError = form.formState.errors.exercises?.root?.message ?? form.formState.errors.exercises?.message

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        {rootError && (
          <Alert variant="destructive">
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        )}

        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="plan-name">Nome</FieldLabel>
              <Input {...field} id="plan-name" maxLength={60} placeholder="Treino A, Pernas..." aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="weekdays"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="plan-weekdays">Dias</FieldLabel>
              <WeekdayPicker id="plan-weekdays" value={field.value} onChange={field.onChange} noneLabel="Sem dia fixo" />
              <FieldDescription>Nesses dias, a ficha aparece na tela Hoje.</FieldDescription>
            </Field>
          )}
        />

        <fieldset className="grid gap-3">
          <legend className="mb-3 text-sm font-medium">Exercícios</legend>
          {exercises.fields.length > 0 && (
            <ol className="grid gap-3">
              {exercises.fields.map((item, index) => (
                <ExerciseFields
                  key={item.id}
                  form={form}
                  index={index}
                  total={exercises.fields.length}
                  onPick={() => setPicking(index)}
                  onMove={(to) => exercises.move(index, to)}
                  onRemove={() => exercises.remove(index)}
                />
              ))}
            </ol>
          )}
          {listError && <p className="text-sm text-destructive">{listError}</p>}
          <Button type="button" variant="outline" className="justify-self-start" onClick={() => setPicking('new')}>
            <Plus />
            Adicionar exercício
          </Button>
        </fieldset>

        <ExercisePickerDialog
          open={picking !== null}
          onOpenChange={(open) => !open && setPicking(null)}
          exercises={list}
          onPick={pick}
          onCreated={(exercise) => setList((current) => [...current, exercise].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')))}
        />

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isSubmitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

interface ExerciseFieldsProps {
  form: UseFormReturn<PlanForm>
  index: number
  total: number
  onPick: () => void
  onMove: (to: number) => void
  onRemove: () => void
}

/** Um exercício da ficha: nome, tipo e os números do tipo escolhido. */
function ExerciseFields({ form, index, total, onPick, onMove, onRemove }: ExerciseFieldsProps) {
  const kind = useWatch({ control: form.control, name: `exercises.${index}.kind` })
  const KindIcon = kind === 'CARDIO' ? HeartPulse : Dumbbell
  const prefix = `exercise-${index}`

  const numberField = (name: 'rest' | 'duration' | 'distance', label: string, decimal = false) => (
    <Controller
      name={`exercises.${index}.${name}`}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} className="gap-1.5">
          <FieldLabel htmlFor={`${prefix}-${name}`} className="text-xs text-muted-foreground">
            {label}
          </FieldLabel>
          <Input
            {...field}
            id={`${prefix}-${name}`}
            inputMode={decimal ? 'decimal' : 'numeric'}
            className="h-8 tabular-nums"
            aria-invalid={fieldState.invalid}
          />
          {fieldState.invalid && <FieldError className="text-xs" errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )

  return (
    <li className="grid gap-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-start gap-2">
        <span className="mt-1.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">
          {index + 1}
        </span>
        <Controller
          name={`exercises.${index}.name`}
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="min-w-40 flex-1 gap-1">
              <Button
                type="button"
                variant="outline"
                onClick={onPick}
                aria-invalid={fieldState.invalid}
                aria-label={field.value ? `Trocar o exercício ${index + 1}: ${field.value}` : `Escolher o exercício ${index + 1}`}
                className="h-9 justify-between gap-2 font-normal"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <KindIcon className="size-4 shrink-0 text-primary" />
                  <span className={cn('truncate', !field.value && 'text-muted-foreground')}>{field.value || 'Escolher exercício'}</span>
                </span>
                <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
              </Button>
              {fieldState.invalid && <FieldError className="text-xs" errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <div className="flex">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Subir" disabled={index === 0} onClick={() => onMove(index - 1)}>
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Descer"
            disabled={index === total - 1}
            onClick={() => onMove(index + 1)}
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Tirar o exercício ${index + 1}`}
            onClick={onRemove}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {kind === 'STRENGTH' ? (
        <div className="grid gap-3 sm:pl-8">
          <SetsFields form={form} index={index} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{numberField('rest', 'Descanso (s)')}</div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:pl-8">
          {numberField('duration', 'Tempo (min)', true)}
          {numberField('distance', 'Distância (km)', true)}
        </div>
      )}
    </li>
  )
}

/** As séries de um exercício com carga: uma linha por série, cada uma com repetições e carga. */
function SetsFields({ form, index }: { form: UseFormReturn<PlanForm>; index: number }) {
  const sets = useFieldArray({ control: form.control, name: `exercises.${index}.sets` })
  const prefix = `exercise-${index}-set`
  const countError = form.formState.errors.exercises?.[index]?.sets?.message

  function addSet() {
    // Copia a última série: na pirâmide, é só ajustar o que muda
    const last = form.getValues(`exercises.${index}.sets`).at(-1)
    sets.append(last ? { ...last } : { reps: '12', weight: '' })
  }

  const setInput = (row: number, name: 'reps' | 'weight', label: string) => (
    <Controller
      name={`exercises.${index}.sets.${row}.${name}`}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} className="gap-1">
          <Input
            {...field}
            id={`${prefix}-${row}-${name}`}
            aria-label={`${label} da ${row + 1}ª série`}
            inputMode={name === 'weight' ? 'decimal' : 'numeric'}
            placeholder={name === 'weight' ? '—' : undefined}
            className="h-8 tabular-nums"
            aria-invalid={fieldState.invalid}
          />
          {fieldState.invalid && <FieldError className="text-xs" errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )

  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-[2.25rem_1fr_1fr_2rem] items-center gap-2 text-xs text-muted-foreground sm:max-w-sm" aria-hidden>
        <span>Série</span>
        <span>Repetições</span>
        <span>Carga (kg)</span>
      </div>
      <ol className="grid gap-1.5">
        {sets.fields.map((item, row) => (
          <li key={item.id} className="grid grid-cols-[2.25rem_1fr_1fr_2rem] items-start gap-2 sm:max-w-sm">
            <span className="flex h-8 items-center text-sm text-muted-foreground tabular-nums">{row + 1}ª</span>
            {setInput(row, 'reps', 'Repetições')}
            {setInput(row, 'weight', 'Carga em kg')}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Tirar a ${row + 1}ª série`}
              disabled={sets.fields.length === 1}
              onClick={() => sets.remove(row)}
              className="text-muted-foreground hover:text-destructive"
            >
              <X />
            </Button>
          </li>
        ))}
      </ol>
      {countError && <p className="text-xs text-destructive">{countError}</p>}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="justify-self-start"
        disabled={sets.fields.length >= 20}
        onClick={addSet}
      >
        <Plus />
        Série
      </Button>
    </div>
  )
}
