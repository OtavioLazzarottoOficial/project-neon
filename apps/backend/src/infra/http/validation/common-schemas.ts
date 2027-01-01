import { z } from 'zod';
import { parseDay } from '@/core/date/day';

/** Validações usadas pelas rotas de mais de um módulo. */

/** Dia no formato "2026-12-29", virando meia-noite UTC. */
export const dateSchema = z.iso.date().transform(parseDay);

/** Mês no formato "2026-12". */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use o formato AAAA-MM');

export const idParamsSchema = z.object({ id: z.uuid() });

/** Dias da semana (0 = domingo ... 6 = sábado); vazio ou ausente = nenhum. Repetidos são ignorados. */
export const weekdaysSchema = z
  .array(z.number().int().min(0).max(6))
  .max(7)
  .default([])
  .transform((days) => [...new Set(days)].sort((a, b) => a - b));

/** Corpo da resposta 400: `{ message, errors: { campo: [mensagens] } }`. */
export function validationError(error: z.ZodError) {
  return { message: 'Validation failed', errors: z.flattenError(error).fieldErrors };
}
