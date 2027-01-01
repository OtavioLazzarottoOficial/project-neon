import { createFileRoute, redirect } from '@tanstack/react-router'

/** Endereço antigo: "Meus dados" agora é um modal. Abre o modal no início. */
export const Route = createFileRoute('/_authenticated/account/profile')({
  beforeLoad: () => {
    throw redirect({ to: '/', search: { account: 'profile' }, replace: true })
  },
})
