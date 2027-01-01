import { getApiErrorMessage } from '@/lib/api-client'

/** Mostrado enquanto o loader da rota carrega os dados. */
export function PageLoading() {
  return <p className="text-muted-foreground">Carregando...</p>
}

/** Mostrado quando o loader da rota falha. */
export function PageError({ error }: { error: unknown }) {
  return <p className="text-destructive">{getApiErrorMessage(error)}</p>
}
