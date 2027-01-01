import { useEffect, useEffectEvent, useState } from 'react'

/**
 * Campo de busca ligado a um valor que mora fora dele (na URL, por exemplo).
 * Avisa `onSearch` só depois de uma pausa na digitação, e acompanha quando o
 * valor de fora muda sozinho (voltar do navegador, link, "Limpar filtros").
 */
export function useDebouncedSearchInput(search: string, onSearch: (term: string) => void, delay = 300) {
  const [input, setInput] = useState(search)
  const [syncedSearch, setSyncedSearch] = useState(search)

  if (search !== syncedSearch) {
    setSyncedSearch(search)
    // Se a mudança veio do próprio campo, mantém o que foi digitado (espaços no fim, por exemplo)
    if (search !== input.trim()) setInput(search)
  }

  const notify = useEffectEvent(onSearch)

  useEffect(() => {
    const term = input.trim()
    if (term === search) return

    const timeout = setTimeout(() => notify(term), delay)
    return () => clearTimeout(timeout)
  }, [input, search, delay])

  return [input, setInput] as const
}
