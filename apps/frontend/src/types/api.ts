import { z } from 'zod'

/** Tipos das respostas do backend usados em mais de uma feature. */

export const roleSchema = z.enum(['EMPLOYEE', 'ADMIN'])

export type Role = z.infer<typeof roleSchema>

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  roles: roleSchema,
  active: z.boolean(),
  createdAt: z.coerce.date(),
})

export type User = z.infer<typeof userSchema>
