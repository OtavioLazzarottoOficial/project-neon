import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { DeleteAccountForm } from '@/features/account/components/delete-account-form'

export const Route = createFileRoute('/_authenticated/account/delete')({
  component: DeleteAccountPage,
})

function DeleteAccountPage() {
  const navigate = useNavigate()

  return <DeleteAccountForm onDeleted={() => navigate({ to: '/login', search: { redirect: undefined }, replace: true })} />
}
