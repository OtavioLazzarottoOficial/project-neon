import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { ResetPassword } from '@/features/auth/components/reset-password'

const searchSchema = z.object({
  token: z.string().optional().catch(undefined),
})

/** Página do link enviado por e-mail: /reset-password?token=... */
export const Route = createFileRoute('/reset-password')({
  validateSearch: (search) => searchSchema.parse(search),
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const { token } = Route.useSearch()
  const navigate = useNavigate()

  return (
    <ResetPassword
      token={token}
      onSuccess={() => navigate({ to: '/login', search: { redirect: undefined }, replace: true })}
    />
  )
}
