import { createFileRoute, redirect } from '@tanstack/react-router'

/** Endereço antigo: "Alterar senha" agora é um modal. Abre o modal no início. */
export const Route = createFileRoute('/_authenticated/account/password')({
  beforeLoad: () => {
    throw redirect({ to: '/', search: { account: 'password' }, replace: true })
  },
})
