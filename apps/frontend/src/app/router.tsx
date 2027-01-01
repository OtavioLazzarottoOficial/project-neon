import { createRouter } from '@tanstack/react-router'
import { routeTree } from '@/app/routeTree.gen'
import { setOnSessionExpired } from '@/lib/api-client'
import { authStorage } from '@/lib/auth-storage'

export const router = createRouter({
  routeTree,
  context: { auth: authStorage },
  defaultPreload: 'intent',
})

// Refresh recusado (sessão encerrada em outro lugar, senha trocada...): volta para o login
setOnSessionExpired(() => {
  void router.navigate({ to: '/login', search: { redirect: router.state.location.href } })
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
