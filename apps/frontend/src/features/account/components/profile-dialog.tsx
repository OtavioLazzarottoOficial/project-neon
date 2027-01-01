import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useRouter } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { Controller, useForm } from 'react-hook-form'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { updateProfile } from '@/features/account/api/update-profile'
import { getApiErrorMessage } from '@/lib/api-client'
import type { User } from '@/types/api'

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Informe o seu nome.').max(200, 'O nome pode ter no máximo 200 caracteres.'),
  email: z.email('Informe um e-mail válido.'),
})

type ProfileForm = z.infer<typeof profileSchema>

interface ProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User
}

/** Modal "Meus dados": edição do nome e do e-mail de quem está logado. */
export function ProfileDialog({ open, onOpenChange, user }: ProfileDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Meus dados</DialogTitle>
          <DialogDescription>Atualize o seu nome e o e-mail que você usa para entrar.</DialogDescription>
        </DialogHeader>
        {/* Montado só com o modal aberto: cada abertura começa com os dados atuais */}
        <ProfileForm user={user} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function ProfileForm({ user, onSaved }: { user: User; onSaved: () => void }) {
  const router = useRouter()

  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  })

  async function onSubmit(data: ProfileForm) {
    try {
      await updateProfile(data)
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('email', { message: 'Este e-mail já está em uso por outra conta.' })
        return
      }

      const errors = (error instanceof AxiosError ? error.response?.data : undefined) as
        | { errors?: Partial<Record<keyof ProfileForm, string[]>> }
        | undefined

      if (errors?.errors) {
        for (const name of ['name', 'email'] as const) {
          const message = errors.errors[name]?.[0]
          if (message) form.setError(name, { message })
        }
        return
      }

      form.setError('root', { message: getApiErrorMessage(error) })
      return
    }

    // Recarrega o usuário logado (menu, página inicial) com os dados novos
    await router.invalidate()
    toast.success('Dados atualizados!')
    onSaved()
  }

  const rootError = form.formState.errors.root?.message
  const { isDirty, isSubmitting } = form.formState

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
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
              <FieldLabel htmlFor="profile-name">Nome</FieldLabel>
              <Input {...field} id="profile-name" autoComplete="name" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="profile-email">E-mail</FieldLabel>
              <Input
                {...field}
                id="profile-email"
                type="email"
                autoComplete="email"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="flex items-center justify-between gap-4 rounded-md border border-destructive/30 px-3 py-2 text-sm">
          <p className="text-muted-foreground">Quer apagar a sua conta de vez?</p>
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" asChild>
            <Link to="/account/delete">Excluir minha conta</Link>
          </Button>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isSubmitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}
