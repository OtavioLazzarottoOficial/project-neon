import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { updateExercise } from '@/features/fitness/api/update-exercise'
import { ExerciseVideo } from '@/features/fitness/components/exercise-video'
import type { Exercise } from '@/features/fitness/types'
import { muscleGroupLabel } from '@/features/fitness/utils/muscle-groups'
import { isYoutubeUrl } from '@/features/fitness/utils/youtube'
import { getApiErrorMessage } from '@/lib/api-client'

interface ExerciseDetailsDialogProps {
  /** Exercício da lista; com só o nome (fora da lista), mostra a busca no YouTube. */
  exercise: Exercise | { name: string } | null
  onOpenChange: (open: boolean) => void
  /** Depois de trocar o vídeo. */
  onSaved?: (exercise: Exercise) => void
}

const isListed = (exercise: Exercise | { name: string }): exercise is Exercise => 'id' in exercise

/** Como fazer o exercício: o vídeo e o campo para colar ou trocar o link. */
export function ExerciseDetailsDialog({ exercise, onOpenChange, onSaved }: ExerciseDetailsDialogProps) {
  return (
    <Dialog open={exercise !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {exercise && (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                {exercise.name}
                {isListed(exercise) && <Badge variant="secondary">{muscleGroupLabel(exercise.muscleGroup)}</Badge>}
              </DialogTitle>
              <DialogDescription>
                {isListed(exercise) ? 'Veja como fazer antes de começar a série.' : 'Este exercício não está mais na sua lista.'}
              </DialogDescription>
            </DialogHeader>
            <ExerciseVideo name={exercise.name} videoUrl={isListed(exercise) ? exercise.videoUrl : null} />
            {isListed(exercise) && <VideoLinkForm key={exercise.id} exercise={exercise} onSaved={onSaved} />}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function VideoLinkForm({ exercise, onSaved }: { exercise: Exercise; onSaved?: (exercise: Exercise) => void }) {
  const [link, setLink] = useState(exercise.videoUrl ?? '')
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const changed = link.trim() !== (exercise.videoUrl ?? '')

  async function save(event: React.FormEvent) {
    event.preventDefault()
    // Não deixa o envio subir para um formulário de fora (o modal é um portal)
    event.stopPropagation()
    const value = link.trim()
    if (value && !isYoutubeUrl(value)) {
      setError('Cole um link do YouTube, como https://youtu.be/...')
      return
    }
    setError(undefined)
    setSaving(true)
    try {
      const saved = await updateExercise(exercise.id, { name: exercise.name, muscleGroup: exercise.muscleGroup, videoUrl: value || null })
      setLink(saved.videoUrl ?? '')
      onSaved?.(saved)
      toast.success(value ? 'Vídeo salvo.' : 'Vídeo tirado.')
    } catch (caught) {
      toast.error(getApiErrorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <Field data-invalid={error !== undefined}>
        <FieldLabel htmlFor="exercise-video-link">Link do vídeo</FieldLabel>
        <div className="flex gap-2">
          <Input
            id="exercise-video-link"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            inputMode="url"
            aria-invalid={error !== undefined}
          />
          <Button type="submit" variant={changed ? 'default' : 'outline'} disabled={saving || !changed}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
        {error ? (
          <FieldError>{error}</FieldError>
        ) : (
          <FieldDescription>Vale link do YouTube (vídeo ou shorts). Deixe vazio para tirar o vídeo.</FieldDescription>
        )}
      </Field>
    </form>
  )
}
