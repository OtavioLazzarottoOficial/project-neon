import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { Controller, useForm, type FieldPath } from 'react-hook-form'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { PasswordInput } from '@/components/input-with-icon'
import { Input } from '@/components/ui/input'
import { register } from '@/features/auth/api/register'
import { getApiErrorMessage } from '@/lib/api-client'
import { signIn } from '@/lib/auth'

const registerFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o seu nome.').max(200, 'O nome pode ter no máximo 200 caracteres.'),
    email: z.email('Informe um e-mail válido.'),
    password: z
      .string()
      .min(6, 'A senha precisa ter pelo menos 6 caracteres.')
      .max(100, 'A senha pode ter no máximo 100 caracteres.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não conferem.',
    path: ['confirmPassword'],
  })

type RegisterForm = z.infer<typeof registerFormSchema>

const fields: {
  name: FieldPath<RegisterForm>
  label: string
  type: string
  autoComplete: string
  placeholder?: string
  description?: string
}[] = [
  { name: 'name', label: 'Nome', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email', placeholder: 'voce@empresa.com' },
  {
    name: 'password',
    label: 'Senha',
    type: 'password',
    autoComplete: 'new-password',
    description: 'Pelo menos 6 caracteres.',
  },
  { name: 'confirmPassword', label: 'Confirme a senha', type: 'password', autoComplete: 'new-password' },
]

interface RegisterFormProps {
  /** Chamado depois de criar a conta e entrar; quem chama decide para onde ir. */
  onSuccess: () => Promise<void> | void
}

/** Cadastro de uma conta nova; depois de criar, já entra com ela. */
export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })

  async function onSubmit({ name, email, password }: RegisterForm) {
    try {
      await register({ name, email, password })
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('email', { message: 'Já existe uma conta com este e-mail.' })
        return
      }

      const errors = (error instanceof AxiosError ? error.response?.data : undefined) as
        | { errors?: Partial<Record<'name' | 'email' | 'password', string[]>> }
        | undefined

      if (errors?.errors && Object.keys(errors.errors).length > 0) {
        for (const name of ['name', 'email', 'password'] as const) {
          const message = errors.errors[name]?.[0]
          if (message) form.setError(name, { message })
        }
        return
      }

      form.setError('root', { message: getApiErrorMessage(error) })
      return
    }

    try {
      await signIn({ email, password })
    } catch (error) {
      // A conta foi criada; só o login automático falhou (limite de tentativas, servidor fora...)
      form.setError('root', {
        message: `Sua conta foi criada, mas não foi possível entrar agora: ${getApiErrorMessage(error)} Tente pela tela de login.`,
      })
      return
    }

    await onSuccess()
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

        {fields.map(({ name, label, type, autoComplete, placeholder, description }) => (
          <Controller
            key={name}
            name={name}
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={name}>{label}</FieldLabel>
                {type === 'password' ? (
                  <PasswordInput
                    {...field}
                    id={name}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    aria-invalid={fieldState.invalid}
                  />
                ) : (
                  <Input
                    {...field}
                    id={name}
                    type={type}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    aria-invalid={fieldState.invalid}
                  />
                )}
                {description && <FieldDescription>{description}</FieldDescription>}
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        ))}

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Criando conta...' : 'Criar conta'}
        </Button>
      </FieldGroup>
    </form>
  )
}
