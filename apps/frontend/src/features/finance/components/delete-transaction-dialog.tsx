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
import { deleteTransaction } from '@/features/finance/api/delete-transaction'
import type { Transaction } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { getApiErrorMessage } from '@/lib/api-client'

interface DeleteTransactionDialogProps {
  /** Lançamento a apagar; sem ele, o diálogo fica fechado. */
  transaction: Transaction | undefined
  onClose: () => void
  onDeleted: () => Promise<void> | void
}

/** Confirmação antes de apagar; numa compra parcelada, pergunta se é só a parcela ou todas. */
export function DeleteTransactionDialog({ transaction, onClose, onDeleted }: DeleteTransactionDialogProps) {
  const [pending, setPending] = useState(false)
  const installment = transaction?.installment

  async function confirm(scope: 'single' | 'all') {
    if (!transaction) return
    setPending(true)
    try {
      await deleteTransaction(transaction.id, scope)
      await onDeleted()
      toast.success(scope === 'all' ? 'Todas as parcelas foram apagadas.' : 'Lançamento apagado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setPending(false)
      onClose()
    }
  }

  return (
    <AlertDialog open={transaction !== undefined} onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar “{transaction?.description}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {installment
              ? `Esta é a parcela ${installment.number} de ${installment.total} (${formatMoney(transaction.amount)}). Você pode apagar só ela ou a compra inteira.`
              : 'O lançamento é apagado de vez. Esta ação não pode ser desfeita.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Voltar</AlertDialogCancel>
          {installment ? (
            <>
              <Button variant="outline" disabled={pending} onClick={() => void confirm('single')}>
                Só esta parcela
              </Button>
              <Button variant="destructive" disabled={pending} onClick={() => void confirm('all')}>
                Todas as parcelas
              </Button>
            </>
          ) : (
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(event) => {
                // Mantém o diálogo aberto enquanto apaga
                event.preventDefault()
                void confirm('single')
              }}
            >
              {pending ? 'Apagando...' : 'Sim, apagar'}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
