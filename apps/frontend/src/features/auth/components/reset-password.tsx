import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { AuthLayout } from '@/components/layouts/auth-layout'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { PasswordInput } from '@/components/input-with-icon'
import { resetPassword } from '@/features/auth/api/reset-password'
import { getApiErrorMessage } from '@/lib/api-client'
import { authStorage } from '@/lib/auth-storage'

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'A senha precisa ter pelo menos 6 caracteres.')
      .max(100, 'A senha pode ter no máximo 100 caracteres.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'As senhas não conferem.',
    path: ['confirmPassword'],
  })

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>

const requestNewLink = (
  <Link to="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
    Pedir um novo link
  </Link>
)

interface ResetPasswordProps {
  /** Token do link do e-mail; sem ele, mostra a tela de link inválido. */
  token: string | undefined
  /** Chamado depois de salvar a nova senha (as sessões já foram encerradas). */
  onSuccess: () => Promise<void> | void
}

/** Criação da nova senha pelo link enviado por e-mail. */
export function ResetPassword({ token, onSuccess }: ResetPasswordProps) {

  const form = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  if (!token) {
    return (
      <AuthLayout title="Link inválido" description="Este endereço não tem o código de recuperação." footer={requestNewLink}>
        <p className="text-sm text-muted-foreground">
          Abra o link exatamente como chegou no e-mail ou peça um novo.
        </p>
      </AuthLayout>
    )
  }

  async function onSubmit({ newPassword }: ResetPasswordForm) {
    try {
      await resetPassword({ token: token!, newPassword })
    } catch (error) {
      form.setError('root', { message: getApiErrorMessage(error) })
      return
    }

    // O backend encerrou todas as sessões do usuário: apaga a deste navegador também
    authStorage.clear()
    toast.success('Senha alterada! Entre com a nova senha.')
    await onSuccess()
  }

  const rootError = form.formState.errors.root?.message

  return (
    <AuthLayout
      title="Criar nova senha"
      description="Escolha uma nova senha. Depois, todas as sessões abertas serão encerradas."
      footer={requestNewLink}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {rootError && (
            <Alert variant="destructive">
              <AlertDescription>{rootError}</AlertDescription>
            </Alert>
          )}

          <Controller
            name="newPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="newPassword">Nova senha</FieldLabel>
                <PasswordInput
                  {...field}
                  id="newPassword"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                <FieldDescription>Pelo menos 6 caracteres.</FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            name="confirmPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="confirmPassword">Confirme a nova senha</FieldLabel>
                <PasswordInput
                  {...field}
                  id="confirmPassword"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </FieldGroup>
      </form>
    </AuthLayout>
  )
}
