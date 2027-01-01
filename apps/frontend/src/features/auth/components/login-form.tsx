import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { Lock, Mail } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { InputWithIcon, PasswordInput } from '@/components/input-with-icon'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { getApiErrorMessage } from '@/lib/api-client'
import { signIn } from '@/lib/auth'

const loginFormSchema = z.object({
  email: z.email('Informe um e-mail válido.'),
  password: z.string().min(6, 'A senha tem pelo menos 6 caracteres.'),
  /** Mantenha-me conectado: a sessão continua depois de fechar o navegador. */
  remember: z.boolean(),
})

type LoginForm = z.infer<typeof loginFormSchema>

function loginErrorMessage(error: unknown) {
  if (error instanceof AxiosError && error.response?.status === 401) {
    return 'E-mail ou senha incorretos.'
  }
  return getApiErrorMessage(error)
}

interface LoginFormProps {
  /** Chamado depois de entrar; quem chama decide para onde ir. */
  onSuccess: () => Promise<void> | void
}

/** Formulário de login: e-mail, senha (com o olho para mostrar) e "Mantenha-me conectado". */
export function LoginForm({ onSuccess }: LoginFormProps) {
  const form = useForm<LoginForm>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '', remember: true },
  })

  async function onSubmit(data: LoginForm) {
    try {
      await signIn(data)
      await onSuccess()
    } catch (error) {
      form.setError('root', { message: loginErrorMessage(error) })
    }
  }

  const rootError = form.formState.errors.root?.message

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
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
              <FieldLabel htmlFor="email" className="sr-only">
                E-mail
              </FieldLabel>
              <InputWithIcon
                {...field}
                icon={Mail}
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Seu e-mail"
                className="h-11"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password" className="sr-only">
                Senha
              </FieldLabel>
              <PasswordInput
                {...field}
                icon={Lock}
                id="password"
                autoComplete="current-password"
                placeholder="Sua senha"
                className="h-11"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="flex items-center justify-between gap-4 text-sm">
          <Controller
            name="remember"
            control={form.control}
            render={({ field }) => (
              <Field orientation="horizontal" className="w-auto gap-2">
                <Checkbox
                  id="remember"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
                <FieldLabel htmlFor="remember" className="font-normal">
                  Mantenha-me conectado
                </FieldLabel>
              </Field>
            )}
          />
          <Link to="/forgot-password" className="shrink-0 font-medium text-primary underline-offset-4 hover:underline">
            Esqueci a senha
          </Link>
        </div>

        <Button
          type="submit"
          size="lg"
          className="mt-2 h-11 w-full rounded-full bg-linear-to-r from-primary to-brand text-base text-primary-foreground hover:opacity-90 dark:to-primary/70"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? 'Entrando...' : 'Entrar'}
        </Button>
      </FieldGroup>
    </form>
  )
}
