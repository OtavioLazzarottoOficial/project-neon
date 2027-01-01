import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { AuthLayout } from '@/components/layouts/auth-layout'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { requestPasswordReset } from '@/features/auth/api/request-password-reset'
import { getApiErrorMessage } from '@/lib/api-client'

const forgotPasswordSchema = z.object({
  email: z.email('Informe um e-mail válido.'),
})

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>

const backToLogin = (
  <Link to="/login" search={{ redirect: undefined }} className="font-medium text-primary underline-offset-4 hover:underline">
    Voltar para o login
  </Link>
)

/** Pedido do link de recuperação, e a confirmação depois de enviar. */
export function ForgotPassword() {
  const [sentTo, setSentTo] = useState<string | null>(null)

  const form = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit({ email }: ForgotPasswordForm) {
    try {
      await requestPasswordReset(email)
      setSentTo(email)
    } catch (error) {
      // 429 (muitas tentativas) já vem com a mensagem do backend
      form.setError('root', { message: getApiErrorMessage(error) })
    }
  }

  if (sentTo) {
    return (
      <AuthLayout title="Confira o seu e-mail" description="O link para criar uma nova senha está a caminho." footer={backToLogin}>
        <Alert>
          <MailCheck />
          <AlertTitle>Pedido recebido</AlertTitle>
          <AlertDescription>
            Se houver uma conta com o e-mail <strong>{sentTo}</strong>, você vai receber um link para redefinir a senha.
            Ele vale por 1 hora e só pode ser usado uma vez.
          </AlertDescription>
        </Alert>
      </AuthLayout>
    )
  }

  const rootError = form.formState.errors.root?.message

  return (
    <AuthLayout
      title="Esqueci minha senha"
      description="Informe o seu e-mail e enviaremos um link para criar uma nova senha."
      footer={backToLogin}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {rootError && (
            <Alert variant="destructive">
              <AlertDescription>{rootError}</AlertDescription>
            </Alert>
          )}

          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="email">E-mail</FieldLabel>
                <Input
                  {...field}
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@empresa.com"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Enviando...' : 'Enviar link'}
          </Button>
        </FieldGroup>
      </form>
    </AuthLayout>
  )
}
