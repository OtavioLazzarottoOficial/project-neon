import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { UsersFilters as Filters } from '@/features/users/api/get-users'
import { useDebouncedSearchInput } from '@/features/users/hooks/use-debounced-search-input'

/** Valor do seletor quando não há filtro (o Select do Radix não aceita ""). */
const ALL = 'all'

interface UsersFiltersProps {
  filters: Filters
  /** Recebe os filtros novos completos; quem chama decide onde guardá-los (a URL). */
  onChange: (filters: Filters, options?: { replace?: boolean }) => void
}

/** Busca por nome ou e-mail e seletores de perfil e status. */
export function UsersFilters({ filters, onChange }: UsersFiltersProps) {
  const { search = '', role, status } = filters
  const hasFilters = Boolean(search || role || status)

  // Cada letra digitada não vira uma entrada no histórico do navegador
  const [searchInput, setSearchInput] = useDebouncedSearchInput(search, (term) =>
    onChange({ ...filters, search: term || undefined }, { replace: true }),
  )

  function clear() {
    setSearchInput('')
    onChange({})
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative w-full max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Buscar por nome ou e-mail"
          aria-label="Buscar por nome ou e-mail"
          maxLength={200}
          className="pl-8"
        />
      </div>

      <Select
        value={role ?? ALL}
        onValueChange={(value) => onChange({ ...filters, role: value === ALL ? undefined : (value as Filters['role']) })}
      >
        <SelectTrigger className="w-44" aria-label="Filtrar por perfil">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos os perfis</SelectItem>
          <SelectItem value="ADMIN">Administradores</SelectItem>
          <SelectItem value="EMPLOYEE">Funcionários</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={status ?? ALL}
        onValueChange={(value) =>
          onChange({ ...filters, status: value === ALL ? undefined : (value as Filters['status']) })
        }
      >
        <SelectTrigger className="w-40" aria-label="Filtrar por status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos os status</SelectItem>
          <SelectItem value="active">Ativos</SelectItem>
          <SelectItem value="inactive">Inativos</SelectItem>
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clear}>
          <X />
          Limpar filtros
        </Button>
      )}
    </div>
  )
}
