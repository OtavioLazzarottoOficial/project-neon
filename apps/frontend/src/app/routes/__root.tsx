import { Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import type { AuthStorage } from '@/lib/auth-storage'

export interface RouterContext {
  auth: AuthStorage
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
})
