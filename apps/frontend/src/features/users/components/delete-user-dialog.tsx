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
import { deleteUser } from '@/features/users/api/delete-user'
import { getApiErrorMessage } from '@/lib/api-client'
import type { User } from '@/types/api'

interface DeleteUserDialogProps {
  /** Usuário a excluir; sem usuário, o diálogo fica fechado. */
  user: User | undefined
  onClose: () => void
  onDeleted: () => Promise<void> | void
}

/** Confirmação antes de excluir um usuário de vez. */
export function DeleteUserDialog({ user, onClose, onDeleted }: DeleteUserDialogProps) {
  const [pending, setPending] = useState(false)

  async function confirm() {
    if (!user) return
    setPending(true)
    try {
      await deleteUser(user.id)
      await onDeleted()
      toast.success(`${user.name} foi excluído.`)
    } catch (error) {
      // 409: último administrador ativo, entre outros
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      onClose()
    }
  }

  return (
    <AlertDialog open={user !== undefined} onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir {user?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            A conta de {user?.email} é apagada de vez e as sessões dela são encerradas. Esta ação não pode ser
            desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Voltar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              // Mantém o diálogo aberto enquanto a exclusão acontece
              event.preventDefault()
              void confirm()
            }}
          >
            {pending ? 'Excluindo...' : 'Sim, excluir'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
