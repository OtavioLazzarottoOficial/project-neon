import { z } from 'zod'

/**
 * Qual modal da conta está aberto, guardado na URL (?account=profile ou
 * ?account=password). Vale em qualquer página logada: assim o modal abre por
 * link de qualquer lugar e sobrevive a um recarregar da página.
 */
export const accountDialogSearchSchema = z.object({
  account: z.enum(['profile', 'password']).optional().catch(undefined),
})

export type AccountDialog = NonNullable<z.infer<typeof accountDialogSearchSchema>['account']>
