import { useState } from 'react'
import { toast } from 'sonner'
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
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { finishWorkout } from '@/features/fitness/api/finish-workout'
import type { Workout } from '@/features/fitness/types'
import { formatWeight } from '@/features/fitness/utils/units'
import { getApiErrorMessage } from '@/lib/api-client'

interface FinishWorkoutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workout: Workout
  /** Séries ainda não marcadas. */
  missingSets: number
  onFinished: (workout: Workout) => void
}

/** Termina o treino com observações opcionais; num treino já terminado, só troca as observações. */
export function FinishWorkoutDialog({ open, onOpenChange, workout, missingSets, onFinished }: FinishWorkoutDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open && <FinishForm workout={workout} missingSets={missingSets} onFinished={onFinished} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function FinishForm({ workout, missingSets, onFinished, onDone }: Omit<FinishWorkoutDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const [notes, setNotes] = useState(workout.notes ?? '')
  const [saving, setSaving] = useState(false)
  const finishing = workout.inProgress

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const saved = await finishWorkout(workout.id, notes.trim() || null)
      onFinished(saved)
      const { setsDone, volume } = saved.summary
      toast.success(
        finishing ? `Treino concluído! ${setsDone} ${setsDone === 1 ? 'série' : 'séries'}, ${formatWeight(volume)} de volume.` : 'Observações salvas.',
      )
      onDone()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{finishing ? 'Terminar treino' : 'Observações do treino'}</DialogTitle>
        <DialogDescription>
          {finishing && missingSets > 0
            ? `${missingSets === 1 ? 'Falta 1 série' : `Faltam ${missingSets} séries`}: ${missingSets === 1 ? 'ela fica' : 'elas ficam'} como não ${missingSets === 1 ? 'feita' : 'feitas'}.`
            : finishing
              ? 'Todas as séries feitas. Bom treino!'
              : 'Como foi o treino, o que mudar na próxima vez.'}
        </DialogDescription>
      </DialogHeader>
      <Field>
        <FieldLabel htmlFor="workout-notes">Observações</FieldLabel>
        <Textarea
          id="workout-notes"
          value={notes}
          maxLength={1000}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Opcional. Ex.: subir a carga do supino na próxima."
        />
      </Field>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            {finishing ? 'Continuar treinando' : 'Cancelar'}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving}>
          {saving ? 'Salvando...' : finishing ? 'Terminar' : 'Salvar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
