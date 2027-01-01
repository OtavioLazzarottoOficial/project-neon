import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { AuthLayout } from '@/components/layouts/auth-layout'
import { LoginForm } from '@/features/auth/components/login-form'
import { safeRedirect } from '@/utils/safe-redirect'

const searchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/login')({
  validateSearch: (search) => searchSchema.parse(search),
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated()) {
      throw redirect({ to: safeRedirect(search.redirect) })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()

  return (
    <AuthLayout
      title="Bem-vindo!"
      description="Entre para ver o seu dia."
      footer={
        <span>
          Ainda não tem conta?{' '}
          <Link
            to="/register"
            search={{ redirect: search.redirect }}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Criar conta
          </Link>
        </span>
      }
    >
      <LoginForm onSuccess={() => navigate({ to: safeRedirect(search.redirect), replace: true })} />
    </AuthLayout>
  )
}
