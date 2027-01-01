import { z } from 'zod'
import { api } from '@/lib/api-client'
import { type User, roleSchema, userSchema } from '@/types/api'

/**
 * Página e filtros da lista, como ficam na URL (/admin/users?page=2&role=ADMIN).
 * Valores inválidos viram "sem filtro" em vez de quebrar a página.
 */
export const usersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1).optional(),
  /** Trecho do nome ou do e-mail. */
  search: z.string().trim().max(200).catch('').optional(),
  role: roleSchema.optional().catch(undefined),
  status: z.enum(['active', 'inactive']).optional().catch(undefined),
})

export type UsersSearch = z.infer<typeof usersSearchSchema>

export type UsersFilters = Omit<UsersSearch, 'page'>

const pageMetaSchema = z.object({
  page: z.number(),
  perPage: z.number(),
  /** Quantos usuários passam nos filtros, somando todas as páginas. */
  total: z.number(),
  /** Pelo menos 1, mesmo sem nenhum usuário. */
  totalPages: z.number(),
})

export type PageMeta = z.infer<typeof pageMetaSchema>

export interface UsersPage {
  users: User[]
  meta: PageMeta
}

/** Lista uma página de usuários (GET /users), em ordem de nome; cada filtro informado restringe a lista. */
export async function getUsers(page: number, { search, role, status }: UsersFilters = {}): Promise<UsersPage> {
  const response = await api.get('/users', {
    params: {
      page,
      search: search || undefined,
      role,
      active: status === undefined ? undefined : status === 'active',
    },
  })
  return z.object({ users: z.array(userSchema), meta: pageMetaSchema }).parse(response.data)
}
