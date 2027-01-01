import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createExercise } from '@/features/fitness/api/create-exercise'
import { updateExercise } from '@/features/fitness/api/update-exercise'
import { type Exercise, type MuscleGroup, muscleGroupSchema } from '@/features/fitness/types'
import { MUSCLE_GROUPS } from '@/features/fitness/utils/muscle-groups'
import { isYoutubeUrl } from '@/features/fitness/utils/youtube'
import { getApiErrorMessage } from '@/lib/api-client'

const exerciseFormSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome ao exercício.').max(80, 'Use no máximo 80 caracteres.'),
  muscleGroup: muscleGroupSchema,
  videoUrl: z.string().refine((value) => !value.trim() || isYoutubeUrl(value), 'Cole um link do YouTube, como https://youtu.be/...'),
})

type ExerciseForm = z.infer<typeof exerciseFormSchema>

interface ExerciseFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Exercício a editar; sem ele, cria um novo. */
  exercise?: Exercise
  /** Nome já preenchido num novo (o que foi buscado e não achou). */
  defaultName?: string
  defaultGroup?: MuscleGroup
  onSaved: (exercise: Exercise) => Promise<void> | void
}

/** Modal para criar ou editar um exercício da lista: nome, grupo muscular e vídeo. */
export function ExerciseFormDialog(props: ExerciseFormDialogProps) {
  const { open, onOpenChange, exercise } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{exercise ? 'Editar exercício' : 'Novo exercício'}</DialogTitle>
          <DialogDescription>
            {exercise ? 'O nome novo também aparece nas fichas que usam o exercício.' : 'Ele entra na sua lista para usar nas fichas.'}
          </DialogDescription>
        </DialogHeader>
        {open && <ExerciseFormContent {...props} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ExerciseFormContent({
  exercise,
  defaultName = '',
  defaultGroup = 'CHEST',
  onSaved,
  onDone,
}: ExerciseFormDialogProps & { onDone: () => void }) {
  const form = useForm<ExerciseForm>({
    resolver: zodResolver(exerciseFormSchema),
    defaultValues: {
      name: exercise?.name ?? defaultName,
      muscleGroup: exercise?.muscleGroup ?? defaultGroup,
      videoUrl: exercise?.videoUrl ?? '',
    },
  })
  const { isSubmitting } = form.formState
  // Um exercício de carga não vira cardio (nem o contrário): as fichas dependem disso
  const groups = exercise
    ? MUSCLE_GROUPS.filter((group) => (group.value === 'CARDIO') === (exercise.muscleGroup === 'CARDIO'))
    : MUSCLE_GROUPS

  async function onSubmit(data: ExerciseForm) {
    const body = { name: data.name.trim(), muscleGroup: data.muscleGroup, videoUrl: data.videoUrl.trim() || null }
    let saved: Exercise
    try {
      saved = exercise ? await updateExercise(exercise.id, body) : await createExercise(body)
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('name', { message: 'Você já tem um exercício com esse nome.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved(saved)
    toast.success(exercise ? 'Exercício atualizado.' : 'Exercício criado.')
    onDone()
  }

  const rootError = form.formState.errors.root?.message

  return (
    <form
      onSubmit={(event) => {
        // O modal pode abrir de dentro do formulário da ficha: no React o envio "sobe" pelo portal
        // e salvaria a ficha junto
        event.stopPropagation()
        void form.handleSubmit(onSubmit)(event)
      }}
      noValidate
    >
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
              <FieldLabel htmlFor="exercise-name">Nome</FieldLabel>
              <Input {...field} id="exercise-name" maxLength={80} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="muscleGroup"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="exercise-group">Grupo</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="exercise-group" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => (
                    <SelectItem key={group.value} value={group.value}>
                      {group.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!exercise && <FieldDescription>Cardio é por tempo e distância; os outros, por séries e carga.</FieldDescription>}
            </Field>
          )}
        />

        <Controller
          name="videoUrl"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="exercise-video">Vídeo</FieldLabel>
              <Input
                {...field}
                id="exercise-video"
                inputMode="url"
                placeholder="https://www.youtube.com/watch?v=..."
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>Opcional. Link do YouTube mostrando como fazer.</FieldDescription>
              )}
            </Field>
          )}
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
