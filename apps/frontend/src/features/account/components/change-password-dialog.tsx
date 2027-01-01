import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { Controller, useForm, type FieldPath } from 'react-hook-form'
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
import { changeOwnPassword } from '@/features/account/api/change-own-password'
import { getApiErrorMessage } from '@/lib/api-client'

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a sua senha atual.'),
    newPassword: z
      .string()
      .min(6, 'A nova senha precisa ter pelo menos 6 caracteres.')
      .max(100, 'A nova senha pode ter no máximo 100 caracteres.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'A nova senha precisa ser diferente da atual.',
    path: ['newPassword'],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'As senhas não conferem.',
    path: ['confirmPassword'],
  })

type ChangePasswordForm = z.infer<typeof changePasswordSchema>

const fields: { name: FieldPath<ChangePasswordForm>; label: string; autoComplete: string; description?: string }[] = [
  { name: 'currentPassword', label: 'Senha atual', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'Nova senha', autoComplete: 'new-password', description: 'Pelo menos 6 caracteres.' },
  { name: 'confirmPassword', label: 'Confirme a nova senha', autoComplete: 'new-password' },
]

const emptyForm: ChangePasswordForm = { currentPassword: '', newPassword: '', confirmPassword: '' }

interface ChangePasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Modal "Alterar senha" de quem está logado. */
export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Alterar senha</DialogTitle>
          <DialogDescription>
            Ao trocar a senha, você continua conectado aqui, e as sessões nos outros dispositivos são encerradas.
          </DialogDescription>
        </DialogHeader>
        {/* Montado só com o modal aberto: cada abertura começa com os campos vazios */}
        <ChangePasswordForm onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function ChangePasswordForm({ onSaved }: { onSaved: () => void }) {
  const form = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: emptyForm,
  })

  async function onSubmit({ currentPassword, newPassword }: ChangePasswordForm) {
    try {
      await changeOwnPassword({ currentPassword, newPassword })
    } catch (error) {
      const data = error instanceof AxiosError ? error.response?.data : undefined
      const errors = (data as { errors?: Record<string, string[]> } | undefined)?.errors

      if (errors) {
        // Erros de validação do backend, campo a campo
        for (const [name, messages] of Object.entries(errors)) {
          if (name === 'currentPassword' || name === 'newPassword') {
            form.setError(name, { message: messages[0] })
          }
        }
      } else if (error instanceof AxiosError && error.response?.status === 400) {
        // "A senha atual está incorreta."
        form.setError('currentPassword', { message: getApiErrorMessage(error) })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    toast.success('Senha alterada! Os outros dispositivos foram desconectados.')
    onSaved()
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

        {fields.map(({ name, label, autoComplete, description }) => (
          <Controller
            key={name}
            name={name}
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={name}>{label}</FieldLabel>
                <Input {...field} id={name} type="password" autoComplete={autoComplete} aria-invalid={fieldState.invalid} />
                {description && <FieldDescription>{description}</FieldDescription>}
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        ))}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={form.formState.isSubmitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}
