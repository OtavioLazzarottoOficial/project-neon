import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { AuthLayout } from '@/components/layouts/auth-layout'
import { RegisterForm } from '@/features/auth/components/register-form'
import { safeRedirect } from '@/utils/safe-redirect'

const searchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/register')({
  validateSearch: (search) => searchSchema.parse(search),
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated()) {
      throw redirect({ to: safeRedirect(search.redirect) })
    }
  },
  component: RegisterPage,
})

function RegisterPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()

  return (
    <AuthLayout
      title="Criar conta"
      description="Preencha os seus dados para acessar o sistema."
      footer={
        <span>
          Já tem uma conta?{' '}
          <Link
            to="/login"
            search={{ redirect: search.redirect }}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Entrar
          </Link>
        </span>
      }
    >
      <RegisterForm onSuccess={() => navigate({ to: safeRedirect(search.redirect), replace: true })} />
    </AuthLayout>
  )
}
