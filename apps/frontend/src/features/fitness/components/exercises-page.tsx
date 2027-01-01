import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { deleteExercise } from '@/features/fitness/api/delete-exercise'
import { ExerciseBrowser } from '@/features/fitness/components/exercise-browser'
import { ExerciseDetailsDialog } from '@/features/fitness/components/exercise-details-dialog'
import { ExerciseFormDialog } from '@/features/fitness/components/exercise-form-dialog'
import type { Exercise } from '@/features/fitness/types'
import { getApiErrorMessage } from '@/lib/api-client'

interface ExercisesPageProps {
  exercises: Exercise[]
  onChanged: () => Promise<void> | void
}

/** Lista de exercícios: buscar, ver o vídeo, criar, editar e apagar. */
export function ExercisesPage({ exercises, onChanged }: ExercisesPageProps) {
  const [viewing, setViewing] = useState<Exercise | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Exercise | undefined>()
  const [deleting, setDeleting] = useState<Exercise | undefined>()
  const [pending, setPending] = useState(false)
  const withVideo = exercises.filter((exercise) => exercise.videoUrl).length

  const openForm = (exercise?: Exercise) => {
    setEditing(exercise)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting) return
    setPending(true)
    try {
      await deleteExercise(deleting.id)
      await onChanged()
      toast.success('Exercício apagado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      setDeleting(undefined)
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Exercícios</h1>
          <p className="text-muted-foreground">
            {exercises.length} exercícios, {withVideo === 1 ? '1 com vídeo' : `${withVideo} com vídeo`}. Toque num para ver como
            fazer.
          </p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus />
          Novo exercício
        </Button>
      </div>

      <Card>
        <CardContent>
          <ExerciseBrowser
            exercises={exercises}
            onSelect={setViewing}
            renderAction={(exercise) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" className="mr-1" aria-label={`Opções de ${exercise.name}`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => openForm(exercise)}>
                    <Pencil />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(exercise)}>
                    <Trash2 />
                    Apagar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          />
        </CardContent>
      </Card>

      <ExerciseDetailsDialog
        exercise={viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        onSaved={(saved) => {
          setViewing(saved)
          void onChanged()
        }}
      />

      <ExerciseFormDialog open={formOpen} onOpenChange={setFormOpen} exercise={editing} onSaved={() => onChanged()} />

      <AlertDialog open={deleting !== undefined} onOpenChange={(open) => !open && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Ele sai da sua lista. As fichas e os treinos que já usam o exercício continuam com o nome.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={pending} onClick={() => void confirmDelete()}>
              {pending ? 'Apagando...' : 'Apagar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
