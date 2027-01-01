import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ExerciseBrowser } from '@/features/fitness/components/exercise-browser'
import { ExerciseFormDialog } from '@/features/fitness/components/exercise-form-dialog'
import type { Exercise } from '@/features/fitness/types'

interface ExercisePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  exercises: Exercise[]
  onPick: (exercise: Exercise) => void
  /** Exercício criado aqui mesmo (entra na lista de quem abriu o seletor). */
  onCreated: (exercise: Exercise) => void
}

/** Escolher o exercício da lista para a ficha; se não achar, cria um novo ali mesmo. */
export function ExercisePickerDialog({ open, onOpenChange, exercises, onPick, onCreated }: ExercisePickerDialogProps) {
  const [creating, setCreating] = useState<string | null>(null)

  function pick(exercise: Exercise) {
    onPick(exercise)
    onOpenChange(false)
  }

  return (
    <>
      {/* Enquanto cria um exercício, o seletor sai da frente (sem fechar: a escolha continua pendente) */}
      <Dialog open={open && creating === null} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Escolher exercício</DialogTitle>
            <DialogDescription>Da sua lista. Não achou? Crie um novo.</DialogDescription>
          </DialogHeader>
          {open && (
            <ExerciseBrowser
              exercises={exercises}
              onSelect={pick}
              autoFocus
              listClassName="max-h-[50svh] overflow-y-auto pr-1"
              footer={(query) => (
                <Button type="button" variant="outline" className="justify-start" onClick={() => setCreating(query)}>
                  <Plus />
                  {query ? `Criar “${query}”` : 'Criar exercício'}
                </Button>
              )}
            />
          )}
        </DialogContent>
      </Dialog>

      <ExerciseFormDialog
        open={creating !== null}
        onOpenChange={(value) => {
          if (!value) setCreating(null)
        }}
        defaultName={creating ?? ''}
        onSaved={(exercise) => {
          onCreated(exercise)
          setCreating(null)
          pick(exercise)
        }}
      />
    </>
  )
}
