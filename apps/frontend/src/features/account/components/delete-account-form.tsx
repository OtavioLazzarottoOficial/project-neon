import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { deleteOwnAccount } from '@/features/account/api/delete-own-account'
import { getApiErrorMessage } from '@/lib/api-client'

const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Informe a sua senha para confirmar.'),
})

type DeleteAccountForm = z.infer<typeof deleteAccountSchema>

interface DeleteAccountFormProps {
  /** Chamado depois de excluir (os tokens deste navegador já foram apagados). */
  onDeleted: () => Promise<void> | void
}

/** Exclusão da própria conta, confirmada com a senha e um diálogo. */
export function DeleteAccountForm({ onDeleted }: DeleteAccountFormProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const form = useForm<DeleteAccountForm>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '' },
  })

  async function handleConfirm() {
    setDeleting(true)

    try {
      await deleteOwnAccount(form.getValues('password'))
    } catch (error) {
      setConfirmOpen(false)

      if (error instanceof AxiosError && error.response?.status === 400) {
        // "A senha atual está incorreta."
        form.setError('password', { message: getApiErrorMessage(error) })
      } else {
        // 409: último administrador ativo, entre outros
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    } finally {
      setDeleting(false)
    }

    toast.success('Sua conta foi excluída.')
    await onDeleted()
  }

  const rootError = form.formState.errors.root?.message

  return (
    <Card className="max-w-md border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">Excluir minha conta</CardTitle>
        <CardDescription>
          A conta e os seus dados são apagados de vez, e todas as sessões são encerradas. Não é possível desfazer.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(() => setConfirmOpen(true))} noValidate>
          <FieldGroup>
            {rootError && (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>Não foi possível excluir a conta</AlertTitle>
                <AlertDescription>{rootError}</AlertDescription>
              </Alert>
            )}

            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="password">Senha atual</FieldLabel>
                  <Input
                    {...field}
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <div className="flex gap-3">
              <Button type="submit" variant="destructive">
                Excluir minha conta
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link to="/" search={{ account: 'profile' }}>
                  Cancelar
                </Link>
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>

      <AlertDialog open={confirmOpen} onOpenChange={(open) => !deleting && setConfirmOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir a conta de vez?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Você será desconectado e não poderá entrar de novo com esta conta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(event) => {
                // Mantém o diálogo aberto enquanto a exclusão acontece
                event.preventDefault()
                void handleConfirm()
              }}
            >
              {deleting ? 'Excluindo...' : 'Sim, excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
