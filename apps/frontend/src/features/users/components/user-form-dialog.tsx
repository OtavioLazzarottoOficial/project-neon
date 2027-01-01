import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { User } from '@/types/api'
import { createUser } from '@/features/users/api/create-user'
import { updateUser } from '@/features/users/api/update-user'
import { getApiErrorMessage } from '@/lib/api-client'

const userFormSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.').max(200, 'O nome pode ter no máximo 200 caracteres.'),
  email: z.email('Informe um e-mail válido.'),
  // Só usada ao criar: na edição o campo não aparece e fica vazio
  password: z.string(),
})

type UserForm = z.infer<typeof userFormSchema>

const createUserFormSchema = userFormSchema.extend({
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
})

interface UserFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Sem usuário, o diálogo cria um novo; com usuário, edita esse. */
  user?: User
  onSaved: () => Promise<void> | void
}

export function UserFormDialog({ open, onOpenChange, user, onSaved }: UserFormDialogProps) {
  const isEditing = user !== undefined

  const form = useForm<UserForm>({
    resolver: zodResolver(isEditing ? userFormSchema : createUserFormSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  // Cada vez que abre, começa com os dados do usuário escolhido (ou vazio)
  useEffect(() => {
    if (open) form.reset({ name: user?.name ?? '', email: user?.email ?? '', password: '' })
  }, [open, user, form])

  async function onSubmit({ name, email, password }: UserForm) {
    try {
      if (isEditing) {
        await updateUser(user.id, { name, email })
      } else {
        await createUser({ name, email, password })
      }
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('email', { message: 'Este e-mail já está em uso por outra conta.' })
        return
      }

      const errors = (error instanceof AxiosError ? error.response?.data : undefined) as
        | { errors?: Partial<Record<keyof UserForm, string[]>> }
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

    await onSaved()
    onOpenChange(false)
  }

  const rootError = form.formState.errors.root?.message
  const { isSubmitting } = form.formState

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar usuário' : 'Novo usuário'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Altere o nome e o e-mail que a pessoa usa para entrar.'
              : 'A conta é criada ativa, com o perfil de funcionário.'}
          </DialogDescription>
        </DialogHeader>

        <form id="user-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {rootError && (
              <Alert variant="destructive">
                <AlertDescription>{rootError}</AlertDescription>
              </Alert>
            )}

            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="user-name">Nome</FieldLabel>
                  <Input {...field} id="user-name" autoComplete="off" aria-invalid={fieldState.invalid} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="user-email">E-mail</FieldLabel>
                  <Input
                    {...field}
                    id="user-email"
                    type="email"
                    autoComplete="off"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            {!isEditing && (
              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="user-password">Senha inicial</FieldLabel>
                    <Input
                      {...field}
                      id="user-password"
                      type="password"
                      autoComplete="new-password"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            )}
          </FieldGroup>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="user-form" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar' : 'Criar usuário'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
