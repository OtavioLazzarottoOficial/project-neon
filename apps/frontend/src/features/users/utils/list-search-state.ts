import type { HistoryState } from '@tanstack/react-router'
import { type UsersSearch, usersSearchSchema } from '@/features/users/api/get-users'

/*
 * A lista manda a página e os filtros atuais para a página de detalhes pelo
 * estado do histórico (não aparece na URL, mas continua lá ao recarregar).
 * Assim o "Voltar para a lista" volta para a mesma busca.
 */

declare module '@tanstack/react-router' {
  interface HistoryState {
    usersListSearch?: unknown
  }
}

/** Estado para o `state` dos links da lista para os detalhes. */
export function listSearchState(search: UsersSearch) {
  return { usersListSearch: search }
}

/** Página e filtros da lista guardados no histórico; sem eles (link direto), a lista sem filtros. */
export function readListSearch(state: HistoryState): UsersSearch {
  const parsed = usersSearchSchema.safeParse(state.usersListSearch ?? {})
  return parsed.success ? parsed.data : {}
}
